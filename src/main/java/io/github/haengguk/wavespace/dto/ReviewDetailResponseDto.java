package io.github.haengguk.wavespace.dto;

import io.github.haengguk.wavespace.models.Album;
import io.github.haengguk.wavespace.models.Review;
import io.github.haengguk.wavespace.models.ReviewTargetType;
import io.github.haengguk.wavespace.models.Song;
import io.github.haengguk.wavespace.models.User;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

// 리뷰 고유 주소 화면용 응답. 곡·앨범 리뷰를 같은 모양의 target으로 내려 줌
public record ReviewDetailResponseDto(
        Long id,
        BigDecimal rating,
        String headline,
        String comment,
        LocalDateTime createdAt,
        LocalDateTime updatedAt,
        int likeCount,
        int commentCount,
        boolean liked,
        Author author,
        Target target,
        Listening listening) {

    public record Author(Long id, String username) {
    }

    // 곡 리뷰이면 songId가 채워지고 앨범 리뷰이면 null. itunesId는 곡은 트랙 ID, 앨범은 컬렉션 ID
    public record Target(
            ReviewTargetType type,
            Long itunesId,
            Long songId,
            String title,
            String artist,
            String imageUrl,
            Integer releaseYear,
            double averageRating,
            int reviewCount) {
    }

    // 작성자가 이 대상을 들은 기록의 수와 마지막 날짜. 기록이 없으면 응답의 listening 자체가 null
    public record Listening(long count, LocalDate lastListenedOn) {
    }

    public static ReviewDetailResponseDto from(Review review, boolean liked, Listening listening) {
        return new ReviewDetailResponseDto(review.getId(), review.getRating(), review.getHeadline(),
                review.getComment(),
                review.getCreatedAt(), review.getUpdatedAt(), review.getLikeCount(), review.getCommentCount(), liked,
                authorOf(review.getUser()), targetOf(review), listening);
    }

    private static Author authorOf(User user) {
        return user == null ? null : new Author(user.getId(), user.getDisplayName());
    }

    private static Target targetOf(Review review) {
        Album album = review.getAlbum();
        if (album != null) {
            return new Target(ReviewTargetType.ALBUM, album.getItunesCollectionId(), null, album.getTitle(),
                    album.getArtist(), album.visibleImageUrl(), album.getReleaseYear(), album.getAverageRating(),
                    album.getReviewCount());
        }
        Song song = review.getSong();
        // 발매 연도를 모르는 곡은 0으로 저장되어 있어 null로 바꿔 내려 줌
        Integer releaseYear = song.getReleaseYear() == 0 ? null : song.getReleaseYear();
        return new Target(ReviewTargetType.SONG, song.getItunesTrackId(), song.getId(), song.getTitle(),
                song.getArtist(), song.visibleImageUrl(), releaseYear, song.getAverageRating(),
                song.getReviewCount());
    }
}
