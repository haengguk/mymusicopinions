package com.example.mymusicopinion.models;

import jakarta.persistence.*;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Getter
@Setter
@Table(name = "reviews")
public class Review {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "song_id")
    private Song song;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "album_id")
    private Album album;

    @Column(name = "rating_half", nullable = false)
    private byte ratingHalf;

    private String comment;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id")
    private User user;

    private LocalDateTime createdAt = LocalDateTime.now();

    @Column(nullable = false)
    @Setter(AccessLevel.NONE)
    private int likeCount = 0;

    private LocalDateTime deletedAt;

    public void markDeleted() {
        this.deletedAt = LocalDateTime.now();
    }

    public boolean isWrittenBy(Long userId) {
        return user != null && userId != null && user.getId().equals(userId);
    }

    // 곡과 앨범 중 정확히 하나를 가리킴(DB의 ck_reviews_target)
    public ReviewTargetType getTargetType() {
        return album != null ? ReviewTargetType.ALBUM : ReviewTargetType.SONG;
    }

    public BigDecimal getRating() {
        return RatingScale.fromHalf(ratingHalf);
    }

    public void setRating(BigDecimal rating) {
        this.ratingHalf = RatingScale.toHalf(rating);
    }

    public void update(BigDecimal rating, String comment) {
        setRating(rating);
        this.comment = comment;
    }

    public void increaseLikeCount() {
        likeCount++;
    }

    public void decreaseLikeCount() {
        likeCount = Math.max(0, likeCount - 1);
    }
}
