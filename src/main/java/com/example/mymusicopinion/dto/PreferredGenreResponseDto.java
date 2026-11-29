package com.example.mymusicopinion.dto;

import com.example.mymusicopinion.models.PreferredGenre;

public record PreferredGenreResponseDto(String code, String label) {

    public static PreferredGenreResponseDto from(PreferredGenre genre) {
        return new PreferredGenreResponseDto(genre.name(), genre.getLabel());
    }
}
