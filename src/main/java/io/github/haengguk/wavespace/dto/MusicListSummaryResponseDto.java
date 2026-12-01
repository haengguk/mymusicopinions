package io.github.haengguk.wavespace.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.github.haengguk.wavespace.models.MusicList;

import java.time.LocalDateTime;
import java.util.List;

// 목록 카드. previewImages는 앞 4개 항목의 커버로, 내려간 곡·앨범처럼 이미지가 없는 항목은 뺌
public record MusicListSummaryResponseDto(
        Long id,
        String title,
        boolean ranked,
        @JsonProperty("private")
        boolean isPrivate,
        boolean pinned,
        int itemCount,
        int likeCount,
        int commentCount,
        LocalDateTime updatedAt,
        Owner owner,
        List<String> previewImages) {

    public record Owner(Long id, String username) {
    }

    public static MusicListSummaryResponseDto of(MusicList list, List<String> previewImages) {
        return new MusicListSummaryResponseDto(list.getId(), list.getTitle(), list.isRanked(), list.isPrivate(),
                list.isPinned(), list.getItemCount(),
                list.getLikeCount(), list.getCommentCount(), list.getUpdatedAt(),
                new Owner(list.getUser().getId(), list.getUser().getDisplayName()), previewImages);
    }
}
