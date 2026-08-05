package com.example.mymusicopinion.dto;

import io.micrometer.common.lang.Nullable;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.Setter;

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
    @Min(1)
    @Max(5)
    private int rating;

    @Nullable
    private String comment;
}
