package com.example.mymusicopinion.dto;

// 저장된 곡의 장르별 곡 수
public record GenreCountResponseDto(String genre, long songCount) {
}
