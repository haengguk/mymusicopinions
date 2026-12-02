package io.github.haengguk.wavespace.services.setlist;

import io.github.haengguk.wavespace.config.SetlistFmProperties;
import org.springframework.stereotype.Component;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;

// 사용자 요청 경로라 기다리지 않음. 간격·일일 예산·정지 구간에 걸리면 바로 거절하고 캐시에 없는 요청만 실패
@Component
public class SetlistCallGuard {

    private final SetlistFmProperties properties;
    private final Clock clock;
    private LocalDate budgetDate;
    private int usedToday;
    private Instant lastCallAt;
    private Instant pausedUntil;

    public SetlistCallGuard(SetlistFmProperties properties, Clock clock) {
        this.properties = properties;
        this.clock = clock;
    }

    public synchronized boolean tryAcquire() {
        Instant now = clock.instant();
        if (pausedUntil != null && now.isBefore(pausedUntil)) {
            return false;
        }
        // 일일 예산은 서비스 시간대(한국)의 날짜 기준
        LocalDate today = LocalDate.ofInstant(now, clock.getZone());
        if (!today.equals(budgetDate)) {
            budgetDate = today;
            usedToday = 0;
        }
        if (usedToday >= properties.dailyBudget()) {
            return false;
        }
        if (lastCallAt != null && Duration.between(lastCallAt, now).compareTo(properties.minInterval()) < 0) {
            return false;
        }
        usedToday++;
        lastCallAt = now;
        return true;
    }

    public synchronized void pause() {
        pausedUntil = clock.instant().plus(properties.pauseAfterThrottle());
    }
}
