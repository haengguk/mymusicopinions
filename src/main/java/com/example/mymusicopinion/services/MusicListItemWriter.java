package com.example.mymusicopinion.services;

import com.example.mymusicopinion.dto.MusicListItemResponseDto;
import com.example.mymusicopinion.exceptions.BusinessException;
import com.example.mymusicopinion.exceptions.ErrorCode;
import com.example.mymusicopinion.models.Album;
import com.example.mymusicopinion.models.MusicList;
import com.example.mymusicopinion.models.MusicListItem;
import com.example.mymusicopinion.models.Song;
import com.example.mymusicopinion.repositories.MusicListItemRepository;
import com.example.mymusicopinion.repositories.MusicListRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

// iTunes 조회가 끝난 뒤 항목 추가만 짧은 트랜잭션으로 반영
@Service
public class MusicListItemWriter {

    private final MusicListRepository musicListRepository;
    private final MusicListItemRepository musicListItemRepository;

    public MusicListItemWriter(MusicListRepository musicListRepository,
            MusicListItemRepository musicListItemRepository) {
        this.musicListRepository = musicListRepository;
        this.musicListItemRepository = musicListItemRepository;
    }

    // 리스트 행 잠금으로 동시 추가가 같은 위치를 받거나 100개 제한을 넘지 않게 함
    @Transactional
    public MusicListItemResponseDto append(Long listId, Long userId, Song song, Album album, String note) {
        MusicList list = musicListRepository.findByIdForUpdate(listId)
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND, "해당 리스트가 없습니다."));
        if (!list.isWrittenBy(userId)) {
            throw new BusinessException(ErrorCode.FORBIDDEN, "리스트 작성자만 수정하거나 삭제할 수 있습니다.");
        }
        if (list.getItemCount() >= MusicList.MAX_ITEMS) {
            throw new BusinessException(ErrorCode.BAD_REQUEST,
                    "항목은 최대 " + MusicList.MAX_ITEMS + "개까지 담을 수 있습니다.");
        }
        boolean duplicated = song != null
                ? musicListItemRepository.existsByListIdAndSongId(listId, song.getId())
                : musicListItemRepository.existsByListIdAndAlbumId(listId, album.getId());
        if (duplicated) {
            throw new BusinessException(ErrorCode.CONFLICT, "이미 리스트에 담긴 곡이나 앨범입니다.");
        }

        int position = musicListItemRepository.findMaxPosition(listId) + 1;
        MusicListItem item = song != null
                ? MusicListItem.ofSong(list, position, song, note)
                : MusicListItem.ofAlbum(list, position, album, note);
        MusicListItem saved = musicListItemRepository.saveAndFlush(item);
        list.changeItemCount(list.getItemCount() + 1);
        return MusicListItemResponseDto.from(saved);
    }
}
