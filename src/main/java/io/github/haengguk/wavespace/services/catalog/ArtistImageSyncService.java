package io.github.haengguk.wavespace.services.catalog;

import io.github.haengguk.wavespace.config.CatalogConfig;
import io.github.haengguk.wavespace.config.WikimediaProperties;
import io.github.haengguk.wavespace.models.Artist;
import io.github.haengguk.wavespace.repositories.ArtistRepository;
import io.github.haengguk.wavespace.services.catalog.ArtistImageWriter.ImageLookup;
import io.github.haengguk.wavespace.services.catalog.WikimediaClient.CommonsFile;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.concurrent.atomic.AtomicBoolean;

// 아티스트 사진을 위키데이터 P2850 ID로만 찾아 공용 라이선스까지 확인한다. 이름으로는 맞추지 않는다.
// 외부 호출은 트랜잭션 밖에서 하고, 결과는 아티스트마다 짧은 트랜잭션으로 저장한다.
@Slf4j
@Service
public class ArtistImageSyncService {

    public record SyncResult(int checked, int found, int none) {
    }

    private final ArtistRepository artistRepository;
    private final ArtistImageWriter writer;
    private final WikimediaClient wikimediaClient;
    private final ThrottledCaller wikimediaCaller;
    private final WikimediaProperties properties;
    private final AtomicBoolean running = new AtomicBoolean(false);

    public ArtistImageSyncService(
            ArtistRepository artistRepository,
            ArtistImageWriter writer,
            WikimediaClient wikimediaClient,
            @Qualifier(CatalogConfig.WIKIMEDIA_CALLER) ThrottledCaller wikimediaCaller,
            WikimediaProperties properties) {
        this.artistRepository = artistRepository;
        this.writer = writer;
        this.wikimediaClient = wikimediaClient;
        this.wikimediaCaller = wikimediaCaller;
        this.properties = properties;
    }

    @Transactional(propagation = Propagation.NEVER)
    public SyncResult syncImages() {
        if (!properties.configured()) {
            log.warn("WIKIMEDIA_USER_AGENT가 설정되지 않아 아티스트 사진 수집을 건너뜁니다.");
            return new SyncResult(0, 0, 0);
        }
        if (!running.compareAndSet(false, true)) {
            log.warn("아티스트 사진 수집이 이미 실행 중이어서 건너뜁니다.");
            return new SyncResult(0, 0, 0);
        }
        int checked = 0;
        int found = 0;
        int none = 0;
        try {
            int registered = writer.registerNewArtists(properties.maxArtistsPerRun() * 5);
            LocalDateTime now = LocalDateTime.now();
            List<Artist> due = artistRepository.findDueForImageCheck(
                    now.minus(properties.foundRecheck()), now.minus(properties.noneRecheck()),
                    PageRequest.of(0, properties.maxArtistsPerRun()));
            log.info("아티스트 사진 수집 시작: 새 아티스트 {}명 등록, 확인 대상 {}명", registered, due.size());
            for (Artist artist : due) {
                try {
                    ImageLookup lookup = lookUp(artist.getItunesArtistId());
                    writer.record(artist.getId(), lookup, LocalDateTime.now());
                    checked++;
                    if (lookup.found()) {
                        found++;
                    } else {
                        none++;
                    }
                } catch (RuntimeException e) {
                    // 호출 제한이나 장애에서는 더 부르지 않고 접는다. 못 끝낸 아티스트는 다음 실행에서 이어 간다.
                    log.warn("아티스트 사진 조회 실패, 이번 실행을 접습니다: {}", e.getClass().getSimpleName());
                    break;
                }
            }
        } finally {
            running.set(false);
        }
        log.info("아티스트 사진 수집 완료: 확인 {}명, 사진 {}명, 없음 {}명", checked, found, none);
        return new SyncResult(checked, found, none);
    }

    private ImageLookup lookUp(long itunesArtistId) {
        Optional<String> item = wikimediaCaller.call(() -> wikimediaClient.findItemByAppleMusicArtistId(itunesArtistId));
        if (item.isEmpty()) {
            return ImageLookup.none(null);
        }
        String wikidataId = item.get();
        Optional<String> fileName = wikimediaCaller.call(() -> wikimediaClient.findImageFileName(wikidataId));
        if (fileName.isEmpty()) {
            return ImageLookup.none(wikidataId);
        }
        Optional<CommonsFile> file = wikimediaCaller.call(() -> wikimediaClient.findFileLicense(fileName.get()));
        if (file.isEmpty() || !isUsable(file.get())) {
            return ImageLookup.none(wikidataId);
        }
        CommonsFile commons = file.get();
        return new ImageLookup(wikidataId, commons.fileName(), blankToNull(commons.author()),
                commons.licenseName(), blankToNull(commons.licenseUrl()));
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
