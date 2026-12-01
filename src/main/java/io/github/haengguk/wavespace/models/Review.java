package io.github.haengguk.wavespace.models;

import jakarta.persistence.*;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Objects;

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

    @Column(length = 3000)
    private String comment;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id")
    private User user;

    private LocalDateTime createdAt = LocalDateTime.now();

    // 별점이나 본문이 실제로 바뀐 때만 채움. 수정한 적 없으면 null
    @Setter(AccessLevel.NONE)
    private LocalDateTime updatedAt;

    @Column(nullable = false)
    @Setter(AccessLevel.NONE)
    private int likeCount = 0;

    @Column(nullable = false)
    @Setter(AccessLevel.NONE)
    private int commentCount = 0;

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

    // 같은 값으로 다시 저장하면 수정됨 표시를 남기지 않음
    public void update(BigDecimal rating, String comment) {
        byte newRatingHalf = RatingScale.toHalf(rating);
        if (newRatingHalf == ratingHalf && Objects.equals(this.comment, comment)) {
            return;
        }
        this.ratingHalf = newRatingHalf;
        this.comment = comment;
        this.updatedAt = LocalDateTime.now();
    }

    public void increaseLikeCount() {
        likeCount++;
    }

    public void decreaseLikeCount() {
        likeCount = Math.max(0, likeCount - 1);
    }

    public void increaseCommentCount() {
        commentCount++;
    }

    public void decreaseCommentCount() {
        commentCount = Math.max(0, commentCount - 1);
    }
}
