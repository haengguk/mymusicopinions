package com.example.mymusicopinion.dto;

import com.example.mymusicopinion.models.Song;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import lombok.Data;

import java.util.List;

@Data
@JsonIgnoreProperties(ignoreUnknown = true)
public class ItunesResponseDto {
    private static final int DEFAULT_RELEASE_YEAR = 2000;

    private int resultCount;
    private List<ItunesResultDto> results;

    @Data
    @JsonIgnoreProperties(ignoreUnknown = true)
    public static class ItunesResultDto {
        private String wrapperType;
        private String kind;
        private Long artistId;
        private Long collectionId;
        private Long trackId;
        private String artistName;
        private String collectionName;
        private String trackName;
        private String artworkUrl100; // 100x100 앨범 이미지
        private String previewUrl; // 30초 미리듣기 주소
        private String releaseDate;
        private String primaryGenreName;

        // 내부 DB에서 채우는 통계
        private int reviewCount;
        private double averageRating;

        public Song toSong() {
            Song song = new Song();
            song.setItunesTrackId(trackId);
            song.setTitle(trackName);
            song.setArtist(artistName);
            song.setAlbum(collectionName);
            song.setImageUrl(artworkUrl100);
            song.setGenre(primaryGenreName != null ? primaryGenreName : "Pop");
            song.setReleaseYear(parseReleaseYear());
            return song;
        }

        private int parseReleaseYear() {
            if (releaseDate == null || releaseDate.length() < 4) {
                return DEFAULT_RELEASE_YEAR;
            }
            try {
                return Integer.parseInt(releaseDate.substring(0, 4));
            } catch (NumberFormatException e) {
                return DEFAULT_RELEASE_YEAR;
            }
        }
    }
}
