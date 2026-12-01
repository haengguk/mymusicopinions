package com.example.mymusicopinion.dto;

import java.time.LocalDate;

public record AlbumStatusResponseDto(
        boolean reviewed,
        ReviewResponseDto myReview,
        boolean listenLater,
        long listenCount,
        LocalDate lastListenedOn) {
}
