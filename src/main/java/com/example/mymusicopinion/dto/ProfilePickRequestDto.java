package com.example.mymusicopinion.dto;

import com.example.mymusicopinion.models.ReviewTargetType;

public record ProfilePickRequestDto(Integer position, ReviewTargetType type, Long itunesId) {
}
