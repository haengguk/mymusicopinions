package io.github.haengguk.wavespace.dto;

import io.github.haengguk.wavespace.models.Activity;
import io.github.haengguk.wavespace.models.Album;
import io.github.haengguk.wavespace.models.ActivityType;
import io.github.haengguk.wavespace.models.Artist;
import io.github.haengguk.wavespace.models.MusicList;
import io.github.haengguk.wavespace.models.Post;
import io.github.haengguk.wavespace.models.Review;
import io.github.haengguk.wavespace.models.ReviewSubjectType;
import io.github.haengguk.wavespace.models.Song;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

// 피드와 프로필 최근 활동의 한 항목. 유형에 맞는 review, post, list 중 하나만 값을 가짐
public record FeedItemResponseDto(
        Long activityId,
        ActivityType type,
        LocalDateTime createdAt,
        Actor actor,
        ReviewSummary review,
        PostSummary post,
        ListSummary list) {

    public record Actor(Long id, String username, String avatarPath) {
    }

    public record ReviewSummary(
            Long id,
            BigDecimal rating,
            String headline,
            String comment,
            int likeCount,
            int commentCount,
            boolean liked,
            // 곡 리뷰가 아니면 null
            SongResponseDto song,
            ReviewSubjectType targetType,
            Long itunesCollectionId,
            String albumTitle,
            String albumArtist,
            String albumImageUrl,
            // 아티스트 리뷰가 아니면 null. artistImage는 찾은 사진이 없어도 null
            Long itunesArtistId,
            String artistName,
            ArtistImageDto artistImage) {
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

    // previewImages는 앞 4개 항목의 커버
    public record ListSummary(
            Long id,
            String title,
            boolean ranked,
            int itemCount,
            int likeCount,
            int commentCount,
            List<String> previewImages) {
    }

    // artistImage는 아티스트 리뷰일 때 응답에 쓸 사진. 고르는 규칙은 ArtistMediaResolver
    public static FeedItemResponseDto ofReview(Activity activity, Review review, boolean liked,
            ArtistImageDto artistImage) {
        Song song = review.getSong();
        Album album = review.getAlbum();
        Artist artist = review.getArtist();
        ReviewSummary summary = switch (review.getSubjectType()) {
            case SONG -> new ReviewSummary(review.getId(), review.getRating(), review.getHeadline(),
                    review.getComment(), review.getLikeCount(), review.getCommentCount(), liked, SongResponseDto.from(song),
                    ReviewSubjectType.SONG, null, null, null, null, null, null, null);
            case ALBUM -> new ReviewSummary(review.getId(), review.getRating(), review.getHeadline(),
                    review.getComment(), review.getLikeCount(), review.getCommentCount(), liked, null,
                    ReviewSubjectType.ALBUM, album.getItunesCollectionId(), album.getTitle(), album.getArtist(),
                    album.visibleImageUrl(), null, null, null);
            case ARTIST -> new ReviewSummary(review.getId(), review.getRating(), review.getHeadline(),
                    review.getComment(), review.getLikeCount(), review.getCommentCount(), liked, null,
                    ReviewSubjectType.ARTIST, null, null, null, null, artist.getItunesArtistId(), artist.getName(),
                    artistImage);
        };
        return new FeedItemResponseDto(activity.getId(), activity.getType(), activity.getCreatedAt(),
                actorOf(activity), summary, null, null);
    }

    public static FeedItemResponseDto ofPost(Activity activity, Post post, boolean liked) {
        PostSummary summary = new PostSummary(post.getId(), post.getTitle(), post.getLikeCount(),
                post.getCommentCount(), liked, post.getSong() == null ? null : SongResponseDto.from(post.getSong()));
        return new FeedItemResponseDto(activity.getId(), activity.getType(), activity.getCreatedAt(),
                actorOf(activity), null, summary, null);
    }

    public static FeedItemResponseDto ofList(Activity activity, MusicList list, List<String> previewImages) {
        ListSummary summary = new ListSummary(list.getId(), list.getTitle(), list.isRanked(), list.getItemCount(),
                list.getLikeCount(), list.getCommentCount(), previewImages);
        return new FeedItemResponseDto(activity.getId(), activity.getType(), activity.getCreatedAt(),
                actorOf(activity), null, null, summary);
    }

    private static Actor actorOf(Activity activity) {
        return new Actor(activity.getActor().getId(), activity.getActor().getDisplayName(),
                activity.getActor().getAvatarPath());
    }
}
