package com.example.mymusicopinion.dto;

import com.example.mymusicopinion.models.Song;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
public class SongResponseDto {
    private Long id;
    private Long itunesTrackId;
    private String title;
    private String artist;
    private String album;
    private String imageUrl;
    private String genre;
    private int releaseYear;
    private Integer durationMs;
    private int likeCount;
    private double averageRating;
    private int reviewCount;

    public static SongResponseDto from(Song song) {
        SongResponseDto dto = new SongResponseDto();
        dto.setId(song.getId());
        dto.setItunesTrackId(song.getItunesTrackId());
        dto.setTitle(song.getTitle());
        dto.setArtist(song.getArtist());
        dto.setAlbum(song.getAlbum());
        dto.setImageUrl(song.getImageUrl());
        dto.setGenre(song.getGenre());
        dto.setReleaseYear(song.getReleaseYear());
        dto.setDurationMs(song.getDurationMs());
        dto.setLikeCount(song.getLikeCount());
        dto.setAverageRating(song.getAverageRating());
        dto.setReviewCount(song.getReviewCount());
        return dto;
    }
}
