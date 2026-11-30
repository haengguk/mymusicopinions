package com.example.mymusicopinion.dto;

import com.example.mymusicopinion.models.ReviewTargetType;

public record MusicListItemRequestDto(ReviewTargetType type, Long itunesId, String note) {
}
