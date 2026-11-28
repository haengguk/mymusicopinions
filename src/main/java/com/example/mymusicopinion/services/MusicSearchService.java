package com.example.mymusicopinion.services;

import com.example.mymusicopinion.dto.ItunesResponseDto.ItunesResultDto;
import com.example.mymusicopinion.models.Song;
import com.example.mymusicopinion.repositories.SongRepository;
import org.springframework.stereotype.Service;

import java.util.Collections;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
public class MusicSearchService {

    private final ItunesClient itunesClient;
    private final SongRepository songRepository;

    public MusicSearchService(ItunesClient itunesClient, SongRepository songRepository) {
        this.itunesClient = itunesClient;
        this.songRepository = songRepository;
    }

    public Optional<ItunesResultDto> lookupTrack(Long trackId) {
        return itunesClient.lookup(trackId);
    }

    public List<ItunesResultDto> searchMusic(String term, String type) {
        if (term == null || term.trim().isEmpty()) {
            return Collections.emptyList();
        }

        List<ItunesResultDto> results = itunesClient.search(term, type).stream()
                .map(ItunesResultDto::copy)
                .toList();

        List<Long> trackIds = results.stream()
                .map(ItunesResultDto::getTrackId)
                .filter(Objects::nonNull)
                .toList();
        if (trackIds.isEmpty()) {
            return results;
        }

        Map<Long, Song> songsByTrackId = songRepository.findByItunesTrackIdIn(trackIds).stream()
                .collect(Collectors.toMap(Song::getItunesTrackId, song -> song));
        for (ItunesResultDto result : results) {
            Song dbSong = songsByTrackId.get(result.getTrackId());
            if (dbSong != null) {
                result.setReviewCount(dbSong.getReviewCount());
                result.setAverageRating(dbSong.getAverageRating());
            }
        }
        return results;
    }

    public List<ItunesResultDto> getArtistAlbums(String artistName) {
        if (artistName == null || artistName.trim().isEmpty()) {
            return Collections.emptyList();
        }

        return itunesClient.searchAlbums(artistName).stream()
                .sorted(Comparator.comparing(
                        (ItunesResultDto album) -> album.getReleaseDate() != null ? album.getReleaseDate() : "")
                        .reversed())
                .toList();
    }
}
