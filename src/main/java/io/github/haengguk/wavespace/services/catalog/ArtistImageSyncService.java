package io.github.haengguk.wavespace.services.catalog;

import io.github.haengguk.wavespace.config.CatalogConfig;
import io.github.haengguk.wavespace.config.WikimediaProperties;
import io.github.haengguk.wavespace.models.Artist;
import io.github.haengguk.wavespace.models.ArtistAliasSource;
import io.github.haengguk.wavespace.models.MbidSource;
import io.github.haengguk.wavespace.repositories.ArtistRepository;
import io.github.haengguk.wavespace.services.catalog.ArtistImageWriter.AliasCandidate;
import io.github.haengguk.wavespace.services.catalog.ArtistImageWriter.ArtistLookup;
import io.github.haengguk.wavespace.services.catalog.ArtistImageWriter.ImageLookup;
import io.github.haengguk.wavespace.services.catalog.ArtistImageWriter.MbidLookup;
import io.github.haengguk.wavespace.services.catalog.WikimediaClient.CommonsFile;
import io.github.haengguk.wavespace.services.catalog.WikimediaClient.WikidataEntity;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.concurrent.atomic.AtomicBoolean;

// 아티스트 사진·MBID·별칭을 위키데이터 P2850 ID로만 찾아 반영. 이름으로는 맞추지 않음
// MBID는 위키데이터 P434를 먼저 쓰고, 없으면 MusicBrainz의 Apple Music 링크 관계로 보완
// 외부 호출은 트랜잭션 밖에서 하고, 결과는 아티스트마다 짧은 트랜잭션으로 저장
@Slf4j
@Service
public class ArtistImageSyncService {

    // interrupted: 조회 실패로 남은 아티스트를 다음 실행으로 넘김. skipReason이 있으면 실행하지 않음
    public record SyncResult(int checked, int found, int none, int withMusicbrainzId, boolean interrupted,
            String skipReason) {

        static SyncResult skipped(String reason) {
            return new SyncResult(0, 0, 0, 0, false, reason);
        }
    }

    // 한 번의 실행 동안만 유지하는 상태. MusicBrainz가 실패하면 그 실행의 나머지는 위키데이터 값만 사용
    private static final class RunState {
        private boolean musicBrainzAvailable;

        private RunState(boolean musicBrainzAvailable) {
            this.musicBrainzAvailable = musicBrainzAvailable;
        }
    }

    private final ArtistRepository artistRepository;
    private final ArtistImageWriter writer;
    private final ArtistRegistrar registrar;
    private final WikimediaClient wikimediaClient;
    private final ThrottledCaller wikimediaCaller;
    private final MusicBrainzClient musicBrainzClient;
    private final ThrottledCaller musicBrainzCaller;
    private final WikimediaProperties properties;
    private final AtomicBoolean running = new AtomicBoolean(false);

    public ArtistImageSyncService(
            ArtistRepository artistRepository,
            ArtistImageWriter writer,
            ArtistRegistrar registrar,
            WikimediaClient wikimediaClient,
            @Qualifier(CatalogConfig.WIKIMEDIA_CALLER) ThrottledCaller wikimediaCaller,
            MusicBrainzClient musicBrainzClient,
            @Qualifier(CatalogConfig.MUSICBRAINZ_CALLER) ThrottledCaller musicBrainzCaller,
            WikimediaProperties properties) {
        this.artistRepository = artistRepository;
        this.writer = writer;
        this.registrar = registrar;
        this.wikimediaClient = wikimediaClient;
        this.wikimediaCaller = wikimediaCaller;
        this.musicBrainzClient = musicBrainzClient;
        this.musicBrainzCaller = musicBrainzCaller;
        this.properties = properties;
    }

    @Transactional(propagation = Propagation.NEVER)
    public SyncResult syncImages() {
        if (!properties.configured()) {
            log.warn("WIKIMEDIA_USER_AGENT가 설정되지 않아 아티스트 사진 수집을 건너뜁니다.");
            return SyncResult.skipped("WIKIMEDIA_USER_AGENT가 없어 건너뜀");
        }
        if (!running.compareAndSet(false, true)) {
            log.warn("아티스트 사진 수집이 이미 실행 중이어서 건너뜁니다.");
            return SyncResult.skipped(CatalogSyncService.ALREADY_RUNNING);
        }
        int checked = 0;
        int found = 0;
        int none = 0;
        int withMusicbrainzId = 0;
        boolean interrupted = false;
        RunState state = new RunState(musicBrainzClient.configured());
        if (!state.musicBrainzAvailable) {
            log.info("MUSICBRAINZ_USER_AGENT가 없어 MBID는 위키데이터 값만 사용합니다.");
        }
        try {
            int registered = registrar.registerNewArtists(properties.maxArtistsPerRun() * 5);
            LocalDateTime now = LocalDateTime.now();
            List<Artist> due = artistRepository.findDueForImageCheck(
                    now.minus(properties.foundRecheck()), now.minus(properties.noneRecheck()),
                    PageRequest.of(0, properties.maxArtistsPerRun()));
            log.info("아티스트 사진 수집 시작: 새 아티스트 {}명 등록, 확인 대상 {}명", registered, due.size());
            for (Artist artist : due) {
                try {
                    ArtistLookup lookup = lookUp(artist, state);
                    writer.record(artist.getId(), lookup, LocalDateTime.now());
                    checked++;
                    if (lookup.image().found()) {
                        found++;
                    } else {
                        none++;
                    }
                    if (lookup.mbid().outcome() == MbidLookup.Outcome.FOUND) {
                        withMusicbrainzId++;
                    }
                } catch (RuntimeException e) {
                    // 위키미디어 호출 제한이나 장애에서는 더 부르지 않고 접음. 못 끝낸 아티스트는 다음 실행에서 이어 감
                    log.warn("아티스트 사진 조회 실패, 이번 실행을 접습니다: {}", e.getClass().getSimpleName());
                    interrupted = true;
                    break;
                }
            }
        } finally {
            running.set(false);
        }
        log.info("아티스트 사진 수집 완료: 확인 {}명, 사진 {}명, 없음 {}명, MBID {}명", checked, found, none,
                withMusicbrainzId);
        return new SyncResult(checked, found, none, withMusicbrainzId, interrupted, null);
    }

    private ArtistLookup lookUp(Artist artist, RunState state) {
        long itunesArtistId = artist.getItunesArtistId();
        Optional<String> item = wikimediaCaller.call(() -> wikimediaClient.findItemByAppleMusicArtistId(itunesArtistId));
        Optional<WikidataEntity> entity = item.isEmpty()
                ? Optional.empty()
                : wikimediaCaller.call(() -> wikimediaClient.findEntity(item.get()));
        String wikidataId = entity.map(WikidataEntity::id).orElse(item.orElse(null));
        ImageLookup image = lookUpImage(wikidataId, entity.map(WikidataEntity::imageFile).orElse(null));
        MbidLookup mbid = artist.getMbidSource() == MbidSource.MANUAL
                ? MbidLookup.unknown()
                : lookUpMusicbrainzId(itunesArtistId, entity, state);
        return new ArtistLookup(image, mbid, aliasCandidates(artist.getName(), entity));
    }

    private ImageLookup lookUpImage(String wikidataId, String fileName) {
        if (fileName == null) {
            return ImageLookup.none(wikidataId);
        }
        Optional<CommonsFile> file = wikimediaCaller.call(() -> wikimediaClient.findFileLicense(fileName));
        if (file.isEmpty() || !isUsable(file.get())) {
            return ImageLookup.none(wikidataId);
        }
        CommonsFile commons = file.get();
        return new ImageLookup(wikidataId, commons.fileName(), blankToNull(commons.author()),
                commons.licenseName(), blankToNull(commons.licenseUrl()));
    }

    // 값이 정확히 하나일 때만 사용. 둘 이상이면 모호하므로 다음 경로로 확인
    private MbidLookup lookUpMusicbrainzId(long itunesArtistId, Optional<WikidataEntity> entity, RunState state) {
        List<String> fromWikidata = entity.map(WikidataEntity::musicbrainzIds).orElse(List.of());
        if (fromWikidata.size() == 1) {
            return MbidLookup.found(fromWikidata.get(0), MbidSource.WIKIDATA);
        }
        if (!musicBrainzClient.configured()) {
            return MbidLookup.noneOnWikidata();
        }
        if (!state.musicBrainzAvailable) {
            return MbidLookup.unknown();
        }
        try {
            for (String country : MusicBrainzClient.STORE_COUNTRIES) {
                List<String> ids = musicBrainzCaller.call(
                        () -> musicBrainzClient.findArtistIdsByAppleMusicUrl(country, itunesArtistId));
                if (ids.size() == 1) {
                    return MbidLookup.found(ids.get(0), MbidSource.MUSICBRAINZ_URL);
                }
                if (ids.size() > 1) {
                    return MbidLookup.none();
                }
            }
            return MbidLookup.none();
        } catch (RuntimeException e) {
            // MusicBrainz 장애가 사진 수집까지 막지 않도록 이번 실행에서만 끄고 기존 값 유지
            log.warn("MusicBrainz 조회 실패, 이번 실행의 나머지는 위키데이터 값만 사용합니다: {}",
                    e.getClass().getSimpleName());
            state.musicBrainzAvailable = false;
            return MbidLookup.unknown();
        }
    }

    // 출처 우선순위(iTunes 이름 → 위키데이터 이름 → 위키데이터 별칭)는 저장할 때 반영
    private List<AliasCandidate> aliasCandidates(String itunesName, Optional<WikidataEntity> entity) {
        List<AliasCandidate> candidates = new ArrayList<>();
        candidates.add(new AliasCandidate(itunesName, ArtistAliasSource.ITUNES));
        entity.ifPresent(found -> {
            ArtistAliasSource labelSource = labelsAreBirthNames(itunesName, found)
                    ? ArtistAliasSource.WIKIDATA_ALIAS : ArtistAliasSource.WIKIDATA_LABEL;
            found.labels().forEach(label -> candidates.add(new AliasCandidate(label, labelSource)));
            found.aliases().forEach(alias -> candidates.add(new AliasCandidate(alias, ArtistAliasSource.WIKIDATA_ALIAS)));
        });
        return candidates;
    }

    // 활동명이 따로 있는 가수의 대표 이름이 본명이면(진영 → 박진영) 다른 언어 대표 이름도 본명 표기라
    // 동명이인 공연에 붙지 않도록 모두 별칭 등급으로 낮춤. 본명이 곧 활동명인 가수(이무진)는 그대로
    private static boolean labelsAreBirthNames(String itunesName, WikidataEntity entity) {
        String stageName = ArtistNames.normalize(itunesName);
        Set<String> birthNames = new HashSet<>();
        entity.birthNames().forEach(name -> birthNames.add(ArtistNames.normalize(name)));
        return entity.labels().stream()
                .map(ArtistNames::normalize)
                .anyMatch(label -> birthNames.contains(label) && !label.equals(stageName));
    }

    // 허용 목록 밖의 라이선스이거나, 저작자 표시가 조건인데 작성자를 알 수 없으면 쓰지 않는다.
    private boolean isUsable(CommonsFile file) {
        if (!ImageLicensePolicy.isAllowed(file.licenseName())) {
            return false;
        }
        return !ImageLicensePolicy.requiresAttribution(file.licenseName()) || !file.author().isBlank();
    }

    private String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value;
    }
}
