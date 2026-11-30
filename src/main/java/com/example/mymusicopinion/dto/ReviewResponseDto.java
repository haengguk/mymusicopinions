package com.example.mymusicopinion.dto;

import com.example.mymusicopinion.models.Review;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
public class ReviewResponseDto {
    private Long id;
    private BigDecimal rating;
    private String comment;
    private LocalDateTime createdAt;
    private Long userId;
    private String username;
    private int likeCount;
    private boolean liked;

    // 곡 정보
    private Long songId;
    private Long songItunesTrackId;
    private String songTitle;
    private String songArtist;
    private String songImageUrl;

    public static ReviewResponseDto from(Review review, boolean liked) {
        ReviewResponseDto dto = from(review);
        dto.setLiked(liked);
        return dto;
    }

    public static ReviewResponseDto from(Review review) {
        ReviewResponseDto dto = new ReviewResponseDto();
        dto.setId(review.getId());
        dto.setRating(review.getRating());
        dto.setComment(review.getComment());
        dto.setCreatedAt(review.getCreatedAt());
        dto.setLikeCount(review.getLikeCount());

        if (review.getUser() != null) {
            dto.setUserId(review.getUser().getId());
            dto.setUsername(review.getUser().getDisplayName());
        }

        if (review.getSong() != null) {
            dto.setSongId(review.getSong().getId());
            dto.setSongItunesTrackId(review.getSong().getItunesTrackId());
            dto.setSongTitle(review.getSong().getTitle());
            dto.setSongArtist(review.getSong().getArtist());
            dto.setSongImageUrl(review.getSong().visibleImageUrl());
        }
        return dto;
    }
}
