package io.github.haengguk.wavespace.dto;

import io.github.haengguk.wavespace.models.Album;
import io.github.haengguk.wavespace.models.MusicListItem;
import io.github.haengguk.wavespace.models.ReviewTargetType;
import io.github.haengguk.wavespace.models.Song;

// itunesId는 곡이면 트랙 ID, 앨범이면 컬렉션 ID. songId는 곡일 때만 채움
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
        String note) {

    public static MusicListItemResponseDto from(MusicListItem item) {
        if (item.getSong() != null) {
            Song song = item.getSong();
            return new MusicListItemResponseDto(item.getId(), item.getPosition(), ReviewTargetType.SONG,
                    song.getItunesTrackId(), song.getId(), song.getTitle(), song.getArtist(), song.visibleImageUrl(),
                    song.getReleaseYear() > 0 ? song.getReleaseYear() : null, item.getNote());
        }
        Album album = item.getAlbum();
        return new MusicListItemResponseDto(item.getId(), item.getPosition(), ReviewTargetType.ALBUM,
                album.getItunesCollectionId(), null, album.getTitle(), album.getArtist(), album.visibleImageUrl(),
                album.getReleaseYear(), item.getNote());
    }
}
