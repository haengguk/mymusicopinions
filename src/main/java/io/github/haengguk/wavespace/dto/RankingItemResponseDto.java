package io.github.haengguk.wavespace.dto;

import io.github.haengguk.wavespace.models.ReviewTargetType;

// 발매 연도를 모르는 대상은 releaseYear가 null. averageRating은 반올림 전 평균을 소수 첫째 자리로 표시한 값
// '이번 주' 정렬이면 averageRating과 ratingCount 모두 그 기간 리뷰만의 값
public record RankingItemResponseDto(
        int rank,
        ReviewTargetType type,
        Long itunesId,
        String title,
        String artist,
        String imageUrl,
        Integer releaseYear,
        double averageRating,
        int ratingCount) {
}
