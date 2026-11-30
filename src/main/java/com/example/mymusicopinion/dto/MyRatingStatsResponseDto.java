package com.example.mymusicopinion.dto;

import java.util.List;

public record MyRatingStatsResponseDto(
        long count,
        double average,
        List<RatingBucketDto> distribution) {
}
