package com.example.mymusicopinion.dto;

import java.util.Map;

public record RatingSummaryResponseDto(
        Long songId,
        long reviewCount,
        double averageRating,
        Map<Integer, Long> counts) {
}
