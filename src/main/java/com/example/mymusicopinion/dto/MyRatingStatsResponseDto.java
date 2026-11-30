package com.example.mymusicopinion.dto;

import java.util.Map;

public record MyRatingStatsResponseDto(
        long count,
        double average,
        Map<Integer, Long> distribution) {
}
