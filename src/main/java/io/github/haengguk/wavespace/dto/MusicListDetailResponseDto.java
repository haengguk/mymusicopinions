package io.github.haengguk.wavespace.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.github.haengguk.wavespace.models.MusicList;
import io.github.haengguk.wavespace.models.MusicListItem;

import java.time.LocalDateTime;
import java.util.List;

public record MusicListDetailResponseDto(
        Long id,
        String title,
        String description,
        boolean ranked,
        @JsonProperty("private")
        boolean isPrivate,
        boolean pinned,
        int itemCount,
        int likeCount,
        int commentCount,
        LocalDateTime createdAt,
        LocalDateTime updatedAt,
        MusicListSummaryResponseDto.Owner owner,
        boolean liked,
        List<MusicListItemResponseDto> items) {

    public static MusicListDetailResponseDto of(MusicList list, List<MusicListItem> items, boolean liked) {
        return new MusicListDetailResponseDto(list.getId(), list.getTitle(), list.getDescription(), list.isRanked(),
                list.isPrivate(), list.isPinned(),
                list.getItemCount(), list.getLikeCount(), list.getCommentCount(), list.getCreatedAt(),
                list.getUpdatedAt(),
                new MusicListSummaryResponseDto.Owner(list.getUser().getId(), list.getUser().getDisplayName()),
                liked, items.stream().map(MusicListItemResponseDto::from).toList());
    }
}
