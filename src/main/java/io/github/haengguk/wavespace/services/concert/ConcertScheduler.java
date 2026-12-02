package io.github.haengguk.wavespace.services.concert;

import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

// 상시 실행 인스턴스 하나에서만 켬. 여러 곳에서 돌면 KOPIS 호출이 겹쳐 IP 차단 위험
@Slf4j
@Component
@ConditionalOnProperty(name = "app.concert.sync.enabled", havingValue = "true")
public class ConcertScheduler {

    private final ConcertSyncService concertSyncService;

    public ConcertScheduler(ConcertSyncService concertSyncService) {
        this.concertSyncService = concertSyncService;
    }

    @Scheduled(cron = "${app.concert.sync.cron:0 30 5 * * *}", zone = "${app.concert.sync.zone:Asia/Seoul}")
    public void syncConcerts() {
        try {
            concertSyncService.sync();
        } catch (RuntimeException e) {
            log.error("공연 동기화 스케줄 실행 중 예상하지 못한 오류: {}", e.getClass().getSimpleName());
        }
    }
}
