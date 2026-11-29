package com.example.mymusicopinion.models;

import jakarta.persistence.*;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.Setter;

@Entity
@Getter
@Setter
@Table(name = "songs")
public class Song {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(unique = true)
    private Long itunesTrackId; // iTunes에서 제공하는 곡 고유 ID

    private String artist;
    private String title;
    private String album;
    private String imageUrl;
    private String genre;
    private int releaseYear;
    // 재생 시간을 모르는 곡(기존 저장 곡 포함)은 null
    private Integer durationMs;
    @Column(nullable = false)
    @Setter(AccessLevel.NONE)
    private int likeCount = 0;

    @Column(nullable = false)
    @Setter(AccessLevel.NONE)
    private double averageRating = 0.0;

    @Column(nullable = false)
    @Setter(AccessLevel.NONE)
    private int reviewCount = 0;

    public void increaseLikeCount() {
        likeCount++;
    }

    public void decreaseLikeCount() {
        likeCount = Math.max(0, likeCount - 1);
    }

    // 평균 평점은 소수점 첫째 자리까지만 저장한다.
    public void applyReviewStats(long reviewCount, Double averageRating) {
        this.reviewCount = (int) reviewCount;
        this.averageRating = averageRating != null ? Math.round(averageRating * 10.0) / 10.0 : 0.0;
    }
}
