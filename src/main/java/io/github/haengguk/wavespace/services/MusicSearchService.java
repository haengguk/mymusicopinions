package io.github.haengguk.wavespace.services;

import io.github.haengguk.wavespace.dto.ArtistProfileResponseDto;
import io.github.haengguk.wavespace.dto.ItunesAlbumLookup;
import io.github.haengguk.wavespace.dto.ItunesResponseDto.ItunesResultDto;
import io.github.haengguk.wavespace.models.Album;
import io.github.haengguk.wavespace.models.Artist;
import io.github.haengguk.wavespace.models.ArtistImageStatus;
import io.github.haengguk.wavespace.models.Song;
import io.github.haengguk.wavespace.repositories.AlbumRepository;
import io.github.haengguk.wavespace.repositories.ArtistRepository;
import io.github.haengguk.wavespace.repositories.SongRepository;
import org.springframework.data.domain.PageRequest;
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
    private final ArtistRepository artistRepository;
    private final AlbumRepository albumRepository;

    public MusicSearchService(ItunesClient itunesClient, SongRepository songRepository,
            ArtistRepository artistRepository, AlbumRepository albumRepository) {
        this.itunesClient = itunesClient;
        this.songRepository = songRepository;
        this.artistRepository = artistRepository;
        this.albumRepository = albumRepository;
    }

    // 뮤직비디오는 곡으로 저장하지 않도록 곡 항목만 반환
    public Optional<ItunesResultDto> lookupTrack(Long trackId) {
        return itunesClient.lookup(trackId).filter(SearchResultDuplicates::isSong);
    }

    public Optional<ItunesAlbumLookup> lookupAlbum(Long collectionId) {
        return itunesClient.lookupAlbum(collectionId);
    }

    public List<ItunesResultDto> searchMusic(String term, String type) {
        if (term == null || term.trim().isEmpty()) {
            return Collections.emptyList();
        }

        if ("album".equalsIgnoreCase(type)) {
            return searchAlbums(term);
        }

        List<ItunesResultDto> results = itunesClient.search(term, type).stream()
                .map(ItunesResultDto::copy)
                .toList();

        List<Long> trackIds = results.stream()
                .map(ItunesResultDto::getTrackId)
                .filter(Objects::nonNull)
                .toList();
        if (trackIds.isEmpty()) {
            return SearchResultDuplicates.representatives(results);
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
        // 리뷰가 달린 버전을 대표로 고를 수 있도록 통계를 채운 뒤 중복 제거
        return SearchResultDuplicates.representatives(results);
    }

    // 저장된 앨범의 통계는 캐시된 결과가 아니라 복사본에만 채움. 앨범 id는 IN 쿼리 한 번으로 조회
    private List<ItunesResultDto> searchAlbums(String term) {
        List<ItunesResultDto> results = itunesClient.searchAlbums(term).stream()
                .map(ItunesResultDto::copy)
                .toList();
        List<Long> collectionIds = results.stream()
                .map(ItunesResultDto::getCollectionId)
                .filter(Objects::nonNull)
                .toList();
        if (collectionIds.isEmpty()) {
            return results;
        }

        Map<Long, Album> albumsById = albumRepository.findByItunesCollectionIdIn(collectionIds).stream()
                .collect(Collectors.toMap(Album::getItunesCollectionId, album -> album));
        for (ItunesResultDto result : results) {
            Album stored = albumsById.get(result.getCollectionId());
            if (stored != null) {
                result.setReviewCount(stored.getReviewCount());
                result.setAverageRating(stored.getAverageRating());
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

    // iTunes 아티스트 ID를 알면 그 ID로, 모르면 같은 이름의 곡이 가장 많은 ID로 찾는다. 사진은 FOUND일 때만 내려 준다.
    public ArtistProfileResponseDto getArtistProfile(String artistName, Long itunesArtistId) {
        Long artistId = itunesArtistId != null ? itunesArtistId : songRepository
                .findArtistIdsByExactName(artistName, PageRequest.of(0, 1)).stream().findFirst().orElse(null);
        if (artistId == null) {
            return ArtistProfileResponseDto.withoutImage(null, artistName);
        }
        Optional<Artist> artist = artistRepository.findByItunesArtistId(artistId);
        if (artist.isEmpty() || artist.get().getImageStatus() != ArtistImageStatus.FOUND) {
            return ArtistProfileResponseDto.withoutImage(artistId, artist.map(Artist::getName).orElse(artistName));
        }
        return ArtistProfileResponseDto.from(artist.get());
    }
}
