package com.example.mymusicopinion.services;

import com.example.mymusicopinion.dto.ItunesResponseDto;
import com.example.mymusicopinion.exceptions.BusinessException;
import com.example.mymusicopinion.exceptions.ErrorCode;
import com.example.mymusicopinion.models.Song;
import com.example.mymusicopinion.repositories.SongRepository;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.MediaType;
import org.springframework.http.converter.json.MappingJackson2HttpMessageConverter;
import org.springframework.stereotype.Service;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestClientResponseException;

import java.util.Arrays;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
public class MusicSearchService {

    private final RestClient restClient;
    private final SongRepository songRepository;

    public MusicSearchService(RestClient.Builder builder,
            SongRepository songRepository) {
        MappingJackson2HttpMessageConverter converter = new MappingJackson2HttpMessageConverter();
        converter.setSupportedMediaTypes(
                Arrays.asList(MediaType.APPLICATION_JSON, MediaType.valueOf("text/javascript")));

        this.restClient = builder
                .baseUrl("https://itunes.apple.com")
                .messageConverters(converters -> converters.add(converter))
                .build();
        this.songRepository = songRepository;
    }

    public Optional<ItunesResponseDto.ItunesResultDto> lookupTrack(Long trackId) {
        try {
            ItunesResponseDto response = restClient.get()
                    .uri(uriBuilder -> uriBuilder
                            .path("/lookup")
                            .queryParam("id", trackId)
                            .queryParam("country", "KR")
                            .build())
                    .retrieve()
                    .body(ItunesResponseDto.class);

            if (response == null || response.getResults() == null) {
                return Optional.empty();
            }
            return response.getResults().stream()
                    .filter(result -> trackId.equals(result.getTrackId()))
                    .findFirst();
        } catch (ResourceAccessException e) {
            throw new BusinessException(ErrorCode.EXTERNAL_API_UNAVAILABLE,
                    "음악 정보 서비스에 연결할 수 없습니다. 잠시 후 다시 시도해주세요.");
        } catch (RestClientResponseException e) {
            HttpStatusCode status = e.getStatusCode();
            ErrorCode errorCode = status.value() == 429 || status.value() == 503
                    ? ErrorCode.EXTERNAL_API_UNAVAILABLE
                    : ErrorCode.EXTERNAL_API_ERROR;
            throw new BusinessException(errorCode, "음악 정보 서비스에서 곡 정보를 가져오지 못했습니다.");
        } catch (RestClientException e) {
            throw new BusinessException(ErrorCode.EXTERNAL_API_ERROR, "음악 정보 서비스에서 곡 정보를 가져오지 못했습니다.");
        }
    }

    public List<ItunesResponseDto.ItunesResultDto> searchMusic(String term, String type) {
        if (term == null || term.trim().isEmpty()) {
            return Collections.emptyList();
        }

        ItunesResponseDto response = restClient.get()
                .uri(uriBuilder -> {
                    uriBuilder
                            .path("/search")
                            .queryParam("term", term)
                            .queryParam("media", "music")
                            .queryParam("country", "KR")
                            .queryParam("limit", 200);

                    if ("song".equalsIgnoreCase(type)) {
                        uriBuilder.queryParam("attribute", "songTerm");
                    } else if ("artist".equalsIgnoreCase(type)) {
                        uriBuilder.queryParam("attribute", "artistTerm");
                    }

                    return uriBuilder.build();
                })
                .retrieve()
                .body(ItunesResponseDto.class);

        if (response == null || response.getResults() == null) {
            return Collections.emptyList();
        }

        List<ItunesResponseDto.ItunesResultDto> results = response.getResults();

        try {
            List<Long> trackIds = results.stream()
                    .map(ItunesResponseDto.ItunesResultDto::getTrackId)
                    .filter(Objects::nonNull)
                    .toList();

            if (!trackIds.isEmpty()) {
                List<Song> dbSongs = songRepository.findByItunesTrackIdIn(trackIds);
                Map<Long, Song> songMap = dbSongs.stream()
                        .collect(Collectors.toMap(Song::getItunesTrackId, song -> song));

                for (ItunesResponseDto.ItunesResultDto result : results) {
                    if (result.getTrackId() != null && songMap.containsKey(result.getTrackId())) {
                        Song dbSong = songMap.get(result.getTrackId());
                        result.setReviewCount(dbSong.getReviewCount());
                        result.setAverageRating(dbSong.getAverageRating());
                    }
                }
            }
        } catch (Exception e) {
            // 통계 병합이 실패해도 외부 검색 결과는 그대로 반환한다.
        }

        return results;
    }

    public List<ItunesResponseDto.ItunesResultDto> getArtistAlbums(String artistName) {
        if (artistName == null || artistName.trim().isEmpty()) {
            return Collections.emptyList();
        }

        ItunesResponseDto response = restClient.get()
                .uri(uriBuilder -> uriBuilder
                        .path("/search")
                        .queryParam("term", artistName)
                        .queryParam("entity", "album")
                        .queryParam("limit", 10)
                        .build())
                .retrieve()
                .body(ItunesResponseDto.class);

        if (response == null || response.getResults() == null) {
            return Collections.emptyList();
        }

        List<ItunesResponseDto.ItunesResultDto> albums = response.getResults();
        albums.sort((a, b) -> {
            String dateA = a.getReleaseDate() != null ? a.getReleaseDate() : "";
            String dateB = b.getReleaseDate() != null ? b.getReleaseDate() : "";
            return dateB.compareTo(dateA);
        });

        return albums;
    }
}
