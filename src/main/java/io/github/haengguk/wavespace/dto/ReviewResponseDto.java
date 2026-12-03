package io.github.haengguk.wavespace.dto;

import io.github.haengguk.wavespace.models.Review;
import io.github.haengguk.wavespace.models.ReviewSubjectType;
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
    private String headline;
    private String comment;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    private Long userId;
    private String username;
    private int likeCount;
    private int commentCount;
    private boolean liked;

    // 곡 정보
    private Long songId;
    private Long songItunesTrackId;
    private String songTitle;
    private String songArtist;
    private String songImageUrl;

    // 대상 구분과 앨범 정보. 곡 리뷰에서는 앨범 필드가, 앨범 리뷰에서는 곡 필드가 null
    private ReviewSubjectType targetType = ReviewSubjectType.SONG;
    private Long itunesCollectionId;
    private String albumTitle;
    private String albumArtist;
    private String albumImageUrl;

    public static ReviewResponseDto from(Review review, boolean liked) {
        ReviewResponseDto dto = from(review);
        dto.setLiked(liked);
        return dto;
    }

    public static ReviewResponseDto from(Review review) {
        ReviewResponseDto dto = new ReviewResponseDto();
        dto.setId(review.getId());
        dto.setRating(review.getRating());
        dto.setHeadline(review.getHeadline());
        dto.setComment(review.getComment());
        dto.setCreatedAt(review.getCreatedAt());
        dto.setUpdatedAt(review.getUpdatedAt());
        dto.setLikeCount(review.getLikeCount());
        dto.setCommentCount(review.getCommentCount());

        if (review.getUser() != null) {
            dto.setUserId(review.getUser().getId());
            dto.setUsername(review.getUser().getDisplayName());
        }

        dto.setTargetType(review.getSubjectType());
        switch (review.getSubjectType()) {
            case SONG -> {
                dto.setSongId(review.getSong().getId());
                dto.setSongItunesTrackId(review.getSong().getItunesTrackId());
                dto.setSongTitle(review.getSong().getTitle());
                dto.setSongArtist(review.getSong().getArtist());
                dto.setSongImageUrl(review.getSong().visibleImageUrl());
            }
            case ALBUM -> {
                dto.setItunesCollectionId(review.getAlbum().getItunesCollectionId());
                dto.setAlbumTitle(review.getAlbum().getTitle());
                dto.setAlbumArtist(review.getAlbum().getArtist());
                dto.setAlbumImageUrl(review.getAlbum().visibleImageUrl());
            }
        }
        return dto;
    }
}
