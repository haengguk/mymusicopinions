package com.example.mymusicopinion.dto;

import com.example.mymusicopinion.models.Song;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import org.springframework.beans.BeanUtils;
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
        private Long trackTimeMillis;

        // 내부 DB에서 채우는 통계
        private int reviewCount;
        private double averageRating;

        // 캐시된 검색 결과에 통계를 덮어쓰지 않도록 복사해서 쓴다.
        public ItunesResultDto copy() {
            ItunesResultDto copy = new ItunesResultDto();
            BeanUtils.copyProperties(this, copy);
            return copy;
        }

        public Song toSong() {
            Song song = new Song();
            song.setItunesTrackId(trackId);
            song.setTitle(trackName);
            song.setArtist(artistName);
            song.setAlbum(collectionName);
            song.setImageUrl(artworkUrl100);
            song.setGenre(primaryGenreName != null ? primaryGenreName : "Pop");
            song.setReleaseYear(parseReleaseYear());
            song.setDurationMs(toDurationMs());
            return song;
        }

        // 0이나 int 범위를 넘는 값은 잘못된 응답으로 보고 저장하지 않는다.
        private Integer toDurationMs() {
            if (trackTimeMillis == null || trackTimeMillis <= 0 || trackTimeMillis > Integer.MAX_VALUE) {
                return null;
            }
            return trackTimeMillis.intValue();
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
