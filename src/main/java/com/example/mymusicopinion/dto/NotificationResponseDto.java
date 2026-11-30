package com.example.mymusicopinion.dto;

import com.example.mymusicopinion.models.Album;
import com.example.mymusicopinion.models.MusicList;
import com.example.mymusicopinion.models.Notification;
import com.example.mymusicopinion.models.NotificationType;
import com.example.mymusicopinion.models.Post;
import com.example.mymusicopinion.models.Review;
import com.example.mymusicopinion.models.ReviewTargetType;
import com.example.mymusicopinion.models.Song;

import java.time.LocalDateTime;

// 팔로우이면 target과 comment가 null, 좋아요이면 comment가 null
public record NotificationResponseDto(
        Long id,
        NotificationType type,
        LocalDateTime createdAt,
        boolean read,
        Actor actor,
        Target target,
        Comment comment) {

    public static final int COMMENT_PREVIEW_LENGTH = 80;

    public record Actor(Long id, String username) {
    }

    // 리뷰이면 곡·앨범의 제목과 커버, 글·리스트이면 제목. 리뷰의 targetType·itunesId는 링크용(곡은 트랙 ID, 앨범은 컬렉션 ID)
    public record Target(Long id, String title, String imageUrl, ReviewTargetType targetType, Long itunesId) {
    }

    // preview는 댓글 앞 80자
    public record Comment(Long id, String preview) {
    }

    public static NotificationResponseDto of(Notification notification, Target target, Comment comment) {
        return new NotificationResponseDto(notification.getId(), notification.getType(),
                notification.getCreatedAt(), notification.isRead(),
                new Actor(notification.getActor().getId(), notification.getActor().getDisplayName()),
                target, comment);
    }

    public static Target targetOf(Review review) {
        Song song = review.getSong();
        if (song != null) {
            return new Target(review.getId(), song.getTitle(), song.visibleImageUrl(), ReviewTargetType.SONG,
                    song.getItunesTrackId());
        }
        Album album = review.getAlbum();
        return new Target(review.getId(), album.getTitle(), album.visibleImageUrl(), ReviewTargetType.ALBUM,
                album.getItunesCollectionId());
    }

    public static Target targetOf(Post post) {
        return new Target(post.getId(), post.getTitle(), null, null, null);
    }

    public static Target targetOf(MusicList list) {
        return new Target(list.getId(), list.getTitle(), null, null, null);
    }

    public static Comment commentOf(Long commentId, String text) {
        return new Comment(commentId, preview(text));
    }

    private static String preview(String text) {
        if (text == null) {
            return "";
        }
        int codePoints = text.codePointCount(0, text.length());
        if (codePoints <= COMMENT_PREVIEW_LENGTH) {
            return text;
        }
        return text.substring(0, text.offsetByCodePoints(0, COMMENT_PREVIEW_LENGTH));
    }
}
