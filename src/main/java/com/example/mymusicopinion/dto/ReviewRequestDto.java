package com.example.mymusicopinion.dto;

import com.example.mymusicopinion.validation.HalfStarRating;
import io.micrometer.common.lang.Nullable;
import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;

@Getter
@Setter
public class ReviewRequestDto {

    // 곡이 아직 없을 때 저장할 정보
    @NotNull
    private Long itunesTrackId;
    private String title;
    private String artist;
    private String album;
    private String imageUrl;
    private int releaseYear;
    private String genre;

    // 리뷰 내용
    @NotNull
    @HalfStarRating
    private BigDecimal rating;

    @Nullable
    private String comment;
}
