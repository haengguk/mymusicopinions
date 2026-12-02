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

// 리스트 카드의 앞 커버를 리스트 번호 묶음 쿼리 한 번으로 가져와 목록 크기와 무관하게 쿼리 수 고정.
// 탐색·사이드 카드는 겹쳐 펼친 커버 10장, 홈 피드·링크 미리보기는 4장
@Component
public class MusicListSummaryAssembler {

    public static final int PREVIEW_COUNT = 4;
    public static final int CARD_PREVIEW_COUNT = 10;

    private final MusicListItemRepository musicListItemRepository;

    public MusicListSummaryAssembler(MusicListItemRepository musicListItemRepository) {
        this.musicListItemRepository = musicListItemRepository;
    }

    public List<MusicListSummaryResponseDto> toSummaries(List<MusicList> lists) {
        Map<Long, List<String>> previews = previewImages(lists.stream().map(MusicList::getId).toList(), CARD_PREVIEW_COUNT);
        return lists.stream()
                .map(list -> MusicListSummaryResponseDto.of(list, previews.getOrDefault(list.getId(), List.of())))
                .toList();
    }

    public Map<Long, List<String>> previewImages(Collection<Long> listIds) {
        return previewImages(listIds, PREVIEW_COUNT);
    }

    public Map<Long, List<String>> previewImages(Collection<Long> listIds, int limit) {
        if (listIds.isEmpty()) {
            return Map.of();
        }
        Map<Long, List<String>> previews = new LinkedHashMap<>();
        for (MusicListItem item : musicListItemRepository.findPreviewItems(listIds, limit)) {
            String imageUrl = item.getSong() != null ? item.getSong().visibleImageUrl()
                    : item.getAlbum().visibleImageUrl();
            if (imageUrl != null) {
                previews.computeIfAbsent(item.getList().getId(), id -> new ArrayList<>()).add(imageUrl);
            }
        }
        return previews;
    }
}
