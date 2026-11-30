package com.example.mymusicopinion.dto;

import com.example.mymusicopinion.models.Activity;
import com.example.mymusicopinion.models.Album;
import com.example.mymusicopinion.models.ActivityType;
import com.example.mymusicopinion.models.Post;
import com.example.mymusicopinion.models.Review;
import com.example.mymusicopinion.models.ReviewTargetType;
import com.example.mymusicopinion.models.Song;

import java.math.BigDecimal;
import java.time.LocalDateTime;

// 피드와 프로필 최근 활동의 한 항목. 유형에 맞는 review 또는 post 한쪽만 값을 가짐
public record FeedItemResponseDto(
        Long activityId,
        ActivityType type,
        LocalDateTime createdAt,
        Actor actor,
        ReviewSummary review,
        PostSummary post) {

    public record Actor(Long id, String username) {
    }

    public record ReviewSummary(
            Long id,
            BigDecimal rating,
            String comment,
            int likeCount,
            boolean liked,
            // 앨범 리뷰이면 null
            SongResponseDto song,
            ReviewTargetType targetType,
            Long itunesCollectionId,
            String albumTitle,
            String albumArtist,
            String albumImageUrl) {
    }

    public record PostSummary(
            Long id,
            String title,
            int likeCount,
            int commentCount,
            boolean liked,
            // 추천글에 곡이 연결되지 않은 경우 null
            SongResponseDto song) {
    }

    public static FeedItemResponseDto ofReview(Activity activity, Review review, boolean liked) {
        Song song = review.getSong();
        Album album = review.getAlbum();
        ReviewSummary summary = new ReviewSummary(review.getId(), review.getRating(), review.getComment(),
                review.getLikeCount(), liked, song == null ? null : SongResponseDto.from(song),
                review.getTargetType(),
                album == null ? null : album.getItunesCollectionId(),
                album == null ? null : album.getTitle(),
                album == null ? null : album.getArtist(),
                album == null ? null : album.visibleImageUrl());
        return new FeedItemResponseDto(activity.getId(), activity.getType(), activity.getCreatedAt(),
                actorOf(activity), summary, null);
    }

    public static FeedItemResponseDto ofPost(Activity activity, Post post, boolean liked) {
        PostSummary summary = new PostSummary(post.getId(), post.getTitle(), post.getLikeCount(),
                post.getCommentCount(), liked, post.getSong() == null ? null : SongResponseDto.from(post.getSong()));
        return new FeedItemResponseDto(activity.getId(), activity.getType(), activity.getCreatedAt(),
                actorOf(activity), null, summary);
    }

    private static Actor actorOf(Activity activity) {
        return new Actor(activity.getActor().getId(), activity.getActor().getDisplayName());
    }
}
