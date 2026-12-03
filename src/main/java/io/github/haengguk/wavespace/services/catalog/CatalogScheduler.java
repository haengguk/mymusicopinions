package io.github.haengguk.wavespace.services.catalog;

import io.github.haengguk.wavespace.config.ReleaseSyncProperties;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

// 더미 데이터를 만드는 DataInitializer와 별개로, app.catalog.sync.enabled=true일 때만 만들어진다.
@Slf4j
@Component
@ConditionalOnProperty(name = "app.catalog.sync.enabled", havingValue = "true")
public class CatalogScheduler {

    private final CatalogSyncService catalogSyncService;
    private final ArtistImageSyncService artistImageSyncService;
    private final ReleaseSyncService releaseSyncService;
    private final ReleaseSyncProperties releaseProperties;

    public CatalogScheduler(CatalogSyncService catalogSyncService, ArtistImageSyncService artistImageSyncService,
            ReleaseSyncService releaseSyncService, ReleaseSyncProperties releaseProperties) {
        this.catalogSyncService = catalogSyncService;
        this.artistImageSyncService = artistImageSyncService;
        this.releaseSyncService = releaseSyncService;
        this.releaseProperties = releaseProperties;
    }

    @Scheduled(cron = "${app.catalog.sync.chart-cron:0 0 4 * * *}", zone = "${app.catalog.sync.zone:Asia/Seoul}")
    public void syncCharts() {
        try {
            catalogSyncService.syncCharts();
        } catch (RuntimeException e) {
            log.error("차트 동기화 스케줄 실행 중 예상하지 못한 오류: {}", e.getClass().getSimpleName());
        }
    }

    @Scheduled(cron = "${app.catalog.sync.revalidate-cron:0 30 4 * * *}",
            zone = "${app.catalog.sync.zone:Asia/Seoul}")
    public void revalidate() {
        try {
            catalogSyncService.revalidate();
        } catch (RuntimeException e) {
            log.error("재검증 스케줄 실행 중 예상하지 못한 오류: {}", e.getClass().getSimpleName());
        }
    }

    // 차트 동기화 뒤에 실행해야 오늘 차트에 든 아티스트가 순회 대상에 들어감
    @Scheduled(cron = "${app.catalog.releases.cron:0 45 4 * * *}", zone = "${app.catalog.sync.zone:Asia/Seoul}")
    public void syncReleases() {
        if (!releaseProperties.enabled()) {
            return;
        }
        try {
            releaseSyncService.sync();
        } catch (RuntimeException e) {
            log.error("신보 수집 스케줄 실행 중 예상하지 못한 오류: {}", e.getClass().getSimpleName());
        }
    }

    @Scheduled(cron = "${app.catalog.sync.artist-image-cron:0 0 5 * * *}",
            zone = "${app.catalog.sync.zone:Asia/Seoul}")
    public void syncArtistImages() {
        try {
            artistImageSyncService.syncImages();
        } catch (RuntimeException e) {
            log.error("아티스트 사진 수집 스케줄 실행 중 예상하지 못한 오류: {}", e.getClass().getSimpleName());
        }
    }
}
