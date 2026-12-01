package com.example.mymusicopinion.dto;

import com.example.mymusicopinion.models.Album;
import com.example.mymusicopinion.models.ReviewTargetType;
import com.example.mymusicopinion.models.Song;

// 들은 기록·나중에 듣기 목록의 대상 요약. itunesId는 곡이면 트랙 ID, 앨범이면 컬렉션 ID이고 songId는 곡일 때만 채움
public record MusicTargetResponseDto(
        ReviewTargetType type,
        Long itunesId,
        Long songId,
        String title,
        String artist,
        String imageUrl,
        Integer releaseYear) {

    public static MusicTargetResponseDto of(Song song) {
        // 발매 연도를 모르는 곡은 0으로 저장되어 있어 null로 바꿔 내려 줌
        return new MusicTargetResponseDto(ReviewTargetType.SONG, song.getItunesTrackId(), song.getId(),
                song.getTitle(), song.getArtist(), song.visibleImageUrl(),
                song.getReleaseYear() > 0 ? song.getReleaseYear() : null);
    }

    public static MusicTargetResponseDto of(Album album) {
        return new MusicTargetResponseDto(ReviewTargetType.ALBUM, album.getItunesCollectionId(), null,
                album.getTitle(), album.getArtist(), album.visibleImageUrl(), album.getReleaseYear());
    }
}
