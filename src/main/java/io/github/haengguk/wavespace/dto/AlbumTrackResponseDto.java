package io.github.haengguk.wavespace.dto;

// 앨범 수록곡 한 줄. 저장된 곡이 아니면 songId는 null이고 통계는 0
public record AlbumTrackResponseDto(
        Long itunesTrackId,
        Integer trackNumber,
        Integer discNumber,
        String title,
        String artist,
        Integer durationMs,
        Long songId,
        double averageRating,
        int reviewCount) {
}
