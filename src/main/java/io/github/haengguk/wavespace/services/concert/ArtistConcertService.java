package io.github.haengguk.wavespace.services.concert;

import io.github.haengguk.wavespace.config.ConcertSyncProperties;
import io.github.haengguk.wavespace.dto.ConcertSummaryResponseDto;
import io.github.haengguk.wavespace.dto.ItunesResponseDto.ItunesResultDto;
import io.github.haengguk.wavespace.models.ConcertStatus;
import io.github.haengguk.wavespace.repositories.ArtistRepository;
import io.github.haengguk.wavespace.repositories.SongRepository;
import io.github.haengguk.wavespace.services.ItunesClient;
import io.github.haengguk.wavespace.services.catalog.ArtistNames;
import io.github.haengguk.wavespace.services.catalog.ArtistRegistrar;
import lombok.extern.slf4j.Slf4j;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;

import java.time.Clock;
import java.time.LocalDate;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.function.Function;
import java.util.stream.Collectors;

// 차트나 리뷰로 곡이 들어오지 않은 아티스트도 화면을 열면 공연이 붙도록, 처음 조회 때 등록하고 다시 매칭.
// 매칭이 트랜잭션 밖에서 돌아야 하므로 조회 서비스와 분리
@Slf4j
@Service
public class ArtistConcertService {

    private final ConcertQueryService queryService;
    private final ArtistRepository artistRepository;
    private final SongRepository songRepository;
    private final ItunesClient itunesClient;
    private final ArtistRegistrar registrar;
    private final ConcertMatchService matchService;
    private final ConcertSyncProperties properties;
    private final Clock clock;

    public ArtistConcertService(ConcertQueryService queryService, ArtistRepository artistRepository,
            SongRepository songRepository, ItunesClient itunesClient, ArtistRegistrar registrar,
            ConcertMatchService matchService, ConcertSyncProperties properties, Clock clock) {
        this.queryService = queryService;
        this.artistRepository = artistRepository;
        this.songRepository = songRepository;
        this.itunesClient = itunesClient;
        this.registrar = registrar;
        this.matchService = matchService;
        this.properties = properties;
        this.clock = clock;
    }

    public List<ConcertSummaryResponseDto> getArtistConcerts(String artistName, Long itunesArtistId,
            ConcertStatus status) {
        Long artistId = itunesArtistId != null ? itunesArtistId : songRepository
                .findArtistIdsByExactName(artistName, PageRequest.of(0, 1)).stream().findFirst().orElse(null);
        if (artistId == null || artistRepository.findByItunesArtistId(artistId).isEmpty()) {
            artistId = registerFromItunes(artistName, artistId);
        }
        return queryService.getArtistConcerts(artistName, artistId, status);
    }

    // 이름은 주소 값이 아니라 iTunes가 돌려준 표기만 사용. 아무 ID에 아무 이름이나 붙여 엉뚱한 공연이 연결되는 것 방지.
    // 앨범 탭과 같은 검색이라 캐시를 같이 씀. iTunes가 실패하면 이번엔 건너뛰고 다음 조회에서 다시 시도
    private Long registerFromItunes(String artistName, Long itunesArtistId) {
        if (artistName == null || artistName.isBlank()) {
            return itunesArtistId;
        }
        List<ItunesResultDto> albums;
        try {
            albums = itunesClient.searchAlbums(artistName);
        } catch (RuntimeException e) {
            log.warn("아티스트 확인용 iTunes 조회 실패로 등록 건너뜀: {}", e.getClass().getSimpleName());
            return itunesArtistId;
        }
        Optional<ItunesResultDto> found = itunesArtistId != null
                ? representative(albums.stream().filter(album -> itunesArtistId.equals(album.getArtistId())).toList())
                : uniqueByName(albums, artistName);
        if (found.isEmpty()) {
            return itunesArtistId;
        }
        Long artistId = found.get().getArtistId();
        if (register(artistId, found.get().getArtistName())) {
            rematch();
        }
        return artistId;
    }

    private boolean register(Long artistId, String name) {
        try {
            return registrar.registerArtist(artistId, name);
        } catch (DataIntegrityViolationException e) {
            // 같은 아티스트를 동시에 연 다른 요청이 먼저 등록
            return false;
        }
    }

    // 등록은 끝났으므로 매칭이 실패해도 다음 정기 매칭에서 연결
    private void rematch() {
        try {
            matchService.matchSince(LocalDate.now(clock).minusDays(properties.pastDays()));
        } catch (RuntimeException e) {
            log.warn("아티스트 등록 뒤 공연 매칭 실패: {}", e.getClass().getSimpleName(), e);
        }
    }

    // 협업 앨범은 "A & B"처럼 표기가 달라지므로 가장 많이 나온 표기를 아티스트 이름으로 사용
    private Optional<ItunesResultDto> representative(List<ItunesResultDto> albums) {
        Map<String, Long> counts = albums.stream()
                .map(ItunesResultDto::getArtistName)
                .filter(Objects::nonNull)
                .collect(Collectors.groupingBy(Function.identity(), Collectors.counting()));
        return albums.stream()
                .filter(album -> album.getArtistName() != null)
                .max(Comparator.comparingLong((ItunesResultDto album) -> counts.get(album.getArtistName()))
                        .thenComparing(album -> -album.getArtistName().length()));
    }

    // ID 없이 이름만 왔을 때는 같은 이름의 아티스트가 하나뿐일 때만 등록
    private Optional<ItunesResultDto> uniqueByName(List<ItunesResultDto> albums, String artistName) {
        String normalized = ArtistNames.normalize(artistName);
        List<ItunesResultDto> sameName = albums.stream()
                .filter(album -> album.getArtistId() != null && album.getArtistName() != null)
                .filter(album -> !normalized.isEmpty() && normalized.equals(ArtistNames.normalize(album.getArtistName())))
                .toList();
        if (sameName.stream().map(ItunesResultDto::getArtistId).distinct().count() != 1) {
            return Optional.empty();
        }
        return Optional.of(sameName.get(0));
    }
}
