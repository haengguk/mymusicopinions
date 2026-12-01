package io.github.haengguk.wavespace.services;

import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Slf4j
@Component
public class EmailTokenCleanupJob {

    private final EmailTokenService emailTokenService;

    public EmailTokenCleanupJob(EmailTokenService emailTokenService) {
        this.emailTokenService = emailTokenService;
    }

    @Scheduled(cron = "${app.mail.token-cleanup-cron:0 40 3 * * *}", zone = "Asia/Seoul")
    public void purge() {
        int removed = emailTokenService.purgeStale();
        log.info("만료된 이메일 토큰 {}건 정리", removed);
    }
}
