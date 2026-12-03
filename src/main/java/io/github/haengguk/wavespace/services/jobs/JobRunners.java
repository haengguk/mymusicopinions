package io.github.haengguk.wavespace.services.jobs;

import io.github.haengguk.wavespace.models.Job;
import io.github.haengguk.wavespace.services.catalog.ArtistImageSyncService;
import io.github.haengguk.wavespace.services.catalog.CatalogSyncService;
import io.github.haengguk.wavespace.services.catalog.ReleaseSyncService;
import io.github.haengguk.wavespace.services.concert.ConcertSyncService;
import org.springframework.stereotype.Component;

import java.util.function.Supplier;

// 외부 데이터 작업의 본문. 예약 실행과 수동 실행이 같은 본문과 같은 상한을 씀
@Component
public class JobRunners {

    private final CatalogSyncService catalogSyncService;
    private final ReleaseSyncService releaseSyncService;
    private final ArtistImageSyncService artistImageSyncService;
    private final ConcertSyncService concertSyncService;

    public JobRunners(CatalogSyncService catalogSyncService, ReleaseSyncService releaseSyncService,
            ArtistImageSyncService artistImageSyncService, ConcertSyncService concertSyncService) {
        this.catalogSyncService = catalogSyncService;
        this.releaseSyncService = releaseSyncService;
        this.artistImageSyncService = artistImageSyncService;
        this.concertSyncService = concertSyncService;
    }

    public Supplier<JobOutcome> body(Job job) {
        return switch (job) {
            case CHART_SYNC -> () -> JobOutcomes.charts(catalogSyncService.syncCharts());
            case CATALOG_REVALIDATE -> () -> JobOutcomes.revalidation(catalogSyncService.revalidate());
            case RELEASE_SYNC -> () -> JobOutcomes.releases(releaseSyncService.sync());
            case ARTIST_IMAGE_SYNC -> () -> JobOutcomes.artistImages(artistImageSyncService.syncImages());
            case CONCERT_SYNC -> () -> JobOutcomes.concerts(concertSyncService.sync());
            case REFRESH_TOKEN_CLEANUP, EMAIL_TOKEN_CLEANUP, STATS_RETENTION ->
                    throw new IllegalArgumentException("정리 작업은 예약으로만 실행: " + job);
        };
    }
}
