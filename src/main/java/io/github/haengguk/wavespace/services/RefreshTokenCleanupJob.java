package io.github.haengguk.wavespace.services;

import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Slf4j
@Component
public class RefreshTokenCleanupJob {

    private final RefreshTokenService refreshTokenService;

    public RefreshTokenCleanupJob(RefreshTokenService refreshTokenService) {
        this.refreshTokenService = refreshTokenService;
    }

    @Scheduled(cron = "${app.auth.cleanup-cron:0 20 3 * * *}", zone = "Asia/Seoul")
    public void purge() {
        int removed = refreshTokenService.purgeStale();
        log.info("만료·폐기된 리프레시 토큰 {}건 정리", removed);
    }
}
