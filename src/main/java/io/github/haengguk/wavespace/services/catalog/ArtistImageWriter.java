package io.github.haengguk.wavespace.services.catalog;

import io.github.haengguk.wavespace.dto.ArtistSeed;
import io.github.haengguk.wavespace.models.Artist;
import io.github.haengguk.wavespace.models.ArtistAlias;
import io.github.haengguk.wavespace.models.ArtistAliasSource;
import io.github.haengguk.wavespace.models.MbidSource;
import io.github.haengguk.wavespace.repositories.ArtistAliasRepository;
import io.github.haengguk.wavespace.repositories.ArtistRepository;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

// 외부 조회가 끝난 뒤 아티스트의 사진·MBID·별칭을 짧은 트랜잭션으로 반영
@Service
public class ArtistImageWriter {

    // 위키데이터 별칭이 많은 아티스트도 매칭 비용이 커지지 않도록 상한
    static final int MAX_ALIASES = 30;

    // 조회로 알아낸 사진 정보. FOUND이면 파일과 크레딧 값이 모두 있다.
    public record ImageLookup(String wikidataId, String file, String author, String licenseName, String licenseUrl) {
        public boolean found() {
            return file != null;
        }

        public static ImageLookup none(String wikidataId) {
            return new ImageLookup(wikidataId, null, null, null, null);
        }
    }

    // MBID 조회 결과. 확인하지 못한 경우와 없다고 확인한 경우를 구분
    public record MbidLookup(Outcome outcome, String musicbrainzId, MbidSource source) {

        public enum Outcome {
            FOUND,
            // 위키데이터와 MusicBrainz 모두 없거나 모호함
            NONE,
            // MusicBrainz를 설정하지 않아 위키데이터만 확인
            NONE_ON_WIKIDATA,
            // MusicBrainz 호출 실패 또는 수동 지정. 기존 값 유지
            UNKNOWN
        }

        public static MbidLookup found(String musicbrainzId, MbidSource source) {
            return new MbidLookup(Outcome.FOUND, musicbrainzId, source);
        }

        public static MbidLookup none() {
            return new MbidLookup(Outcome.NONE, null, null);
        }

        public static MbidLookup noneOnWikidata() {
            return new MbidLookup(Outcome.NONE_ON_WIKIDATA, null, null);
        }

        public static MbidLookup unknown() {
            return new MbidLookup(Outcome.UNKNOWN, null, null);
        }
    }

    public record AliasCandidate(String alias, ArtistAliasSource source) {
    }

    // 아티스트 한 명의 조회 결과 전체. 한 트랜잭션으로 반영
    public record ArtistLookup(ImageLookup image, MbidLookup mbid, List<AliasCandidate> aliases) {
    }

    private final ArtistRepository artistRepository;
    private final ArtistAliasRepository artistAliasRepository;

    public ArtistImageWriter(ArtistRepository artistRepository, ArtistAliasRepository artistAliasRepository) {
        this.artistRepository = artistRepository;
        this.artistAliasRepository = artistAliasRepository;
    }

    // 곡에는 있지만 아직 artists에 없는 아티스트를 PENDING으로 등록한다. 반환값은 등록한 수
    @Transactional
    public int registerNewArtists(int limit) {
        List<ArtistSeed> seeds = artistRepository.findUnregistered(PageRequest.of(0, limit));
        artistRepository.saveAll(seeds.stream().map(seed -> new Artist(seed.itunesArtistId(), seed.name())).toList());
        return seeds.size();
    }

    @Transactional
    public void record(Long artistId, ArtistLookup lookup, LocalDateTime checkedAt) {
        Artist artist = artistRepository.findById(artistId).orElseThrow();
        ImageLookup image = lookup.image();
        if (image.found()) {
            artist.applyFoundImage(image.wikidataId(), image.file(), image.author(), image.licenseName(),
                    image.licenseUrl(), checkedAt);
        } else {
            artist.applyNoImage(image.wikidataId(), checkedAt);
        }
        recordMusicbrainzId(artist, lookup.mbid(), checkedAt);
        replaceAliases(artist, lookup.aliases());
    }

    private void recordMusicbrainzId(Artist artist, MbidLookup mbid, LocalDateTime checkedAt) {
        switch (mbid.outcome()) {
            case FOUND -> artist.recordMusicbrainzId(mbid.musicbrainzId(), mbid.source(), checkedAt);
            case NONE -> artist.recordMusicbrainzId(null, null, checkedAt);
            case NONE_ON_WIKIDATA -> artist.recordMusicbrainzIdMissingOnWikidata(checkedAt);
            case UNKNOWN -> {
            }
        }
    }

    // 수동 별칭은 유지하고, 나머지는 이번 조회 결과와 같아지도록 추가·교체·삭제
    private void replaceAliases(Artist artist, List<AliasCandidate> candidates) {
        Map<String, AliasCandidate> wanted = byNormalized(candidates);
        for (ArtistAlias existing : artistAliasRepository.findByArtistId(artist.getId())) {
            AliasCandidate candidate = wanted.remove(existing.getNormalized());
            if (existing.getSource() == ArtistAliasSource.MANUAL) {
                continue;
            }
            if (candidate == null) {
                artistAliasRepository.delete(existing);
            } else if (!candidate.alias().equals(existing.getAlias()) || candidate.source() != existing.getSource()) {
                existing.replace(candidate.alias(), candidate.source());
            }
        }
        wanted.forEach((normalized, candidate) -> artistAliasRepository.save(
                new ArtistAlias(artist, candidate.alias(), normalized, candidate.source())));
    }

    // 같은 정규화 값은 출처 우선순위가 높은 표기 하나만 남김
    private Map<String, AliasCandidate> byNormalized(List<AliasCandidate> candidates) {
        Map<String, AliasCandidate> result = new LinkedHashMap<>();
        candidates.stream()
                .filter(candidate -> candidate.alias() != null)
                .map(candidate -> new AliasCandidate(candidate.alias().trim(), candidate.source()))
                .filter(candidate -> !candidate.alias().isEmpty() && candidate.alias().length() <= ArtistAlias.MAX_LENGTH)
                .sorted(Comparator.comparing(AliasCandidate::source))
                .forEach(candidate -> {
                    String normalized = ArtistNames.normalize(candidate.alias());
                    if (!normalized.isEmpty() && normalized.length() <= ArtistAlias.MAX_LENGTH
                            && result.size() < MAX_ALIASES) {
                        result.putIfAbsent(normalized, candidate);
                    }
                });
        return result;
    }
}
