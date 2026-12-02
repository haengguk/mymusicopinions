package io.github.haengguk.wavespace.dto;

import io.github.haengguk.wavespace.models.Album;
import io.github.haengguk.wavespace.models.MusicListItem;
import io.github.haengguk.wavespace.models.ReviewTargetType;
import io.github.haengguk.wavespace.models.Song;

import java.time.LocalDateTime;

// itunesId는 곡이면 트랙 ID, 앨범이면 컬렉션 ID. songId는 곡일 때만 채움.
// genre·averageRating·reviewCount·addedAt은 상세 화면의 정렬·필터용
public record MusicListItemResponseDto(
        Long itemId,
        int position,
        ReviewTargetType type,
        Long itunesId,
        Long songId,
        String title,
        String artist,
        String imageUrl,
        Integer releaseYear,
        String genre,
        double averageRating,
        int reviewCount,
        LocalDateTime addedAt,
        String note) {

    public static MusicListItemResponseDto from(MusicListItem item) {
        if (item.getSong() != null) {
            Song song = item.getSong();
            return new MusicListItemResponseDto(item.getId(), item.getPosition(), ReviewTargetType.SONG,
                    song.getItunesTrackId(), song.getId(), song.getTitle(), song.getArtist(), song.visibleImageUrl(),
                    song.getReleaseYear() > 0 ? song.getReleaseYear() : null, song.getGenre(), song.getAverageRating(),
                    song.getReviewCount(), item.getCreatedAt(), item.getNote());
        }
        Album album = item.getAlbum();
        return new MusicListItemResponseDto(item.getId(), item.getPosition(), ReviewTargetType.ALBUM,
                album.getItunesCollectionId(), null, album.getTitle(), album.getArtist(), album.visibleImageUrl(),
                album.getReleaseYear(), album.getGenre(), album.getAverageRating(), album.getReviewCount(),
                item.getCreatedAt(), item.getNote());
    }
}
