package io.github.haengguk.wavespace.services;

import io.github.haengguk.wavespace.dto.MusicListSummaryResponseDto;
import io.github.haengguk.wavespace.models.MusicList;
import io.github.haengguk.wavespace.models.MusicListItem;
import io.github.haengguk.wavespace.repositories.MusicListItemRepository;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.Collection;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

// 리스트 카드의 앞 4개 커버를 리스트 번호 묶음 쿼리 한 번으로 가져와 목록 크기와 무관하게 쿼리 수 고정
@Component
public class MusicListSummaryAssembler {

    public static final int PREVIEW_COUNT = 4;

    private final MusicListItemRepository musicListItemRepository;

    public MusicListSummaryAssembler(MusicListItemRepository musicListItemRepository) {
        this.musicListItemRepository = musicListItemRepository;
    }

    public List<MusicListSummaryResponseDto> toSummaries(List<MusicList> lists) {
        Map<Long, List<String>> previews = previewImages(lists.stream().map(MusicList::getId).toList());
        return lists.stream()
                .map(list -> MusicListSummaryResponseDto.of(list, previews.getOrDefault(list.getId(), List.of())))
                .toList();
    }

    public Map<Long, List<String>> previewImages(Collection<Long> listIds) {
        if (listIds.isEmpty()) {
            return Map.of();
        }
        Map<Long, List<String>> previews = new LinkedHashMap<>();
        for (MusicListItem item : musicListItemRepository.findPreviewItems(listIds, PREVIEW_COUNT)) {
            String imageUrl = item.getSong() != null ? item.getSong().visibleImageUrl()
                    : item.getAlbum().visibleImageUrl();
            if (imageUrl != null) {
                previews.computeIfAbsent(item.getList().getId(), id -> new ArrayList<>()).add(imageUrl);
            }
        }
        return previews;
    }
}
