package io.github.haengguk.wavespace.dto;

// 추천글이 많이 달린 곡. 추천글 수만 담는다.
public record RecommendedSongResponseDto(
        Long songId,
        Long itunesTrackId,
        String title,
        String artist,
        String imageUrl,
        long postCount) {
}
