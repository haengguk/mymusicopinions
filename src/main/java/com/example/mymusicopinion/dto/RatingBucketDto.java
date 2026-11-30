package com.example.mymusicopinion.dto;

import java.math.BigDecimal;

public record RatingBucketDto(BigDecimal rating, long count) {
}
