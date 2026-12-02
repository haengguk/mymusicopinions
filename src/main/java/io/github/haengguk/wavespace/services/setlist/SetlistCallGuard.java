package io.github.haengguk.wavespace.services.setlist;

import io.github.haengguk.wavespace.config.SetlistFmProperties;
import org.springframework.stereotype.Component;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;

// 사용자 요청 경로라 오래 기다리지 않음. 일일 예산·정지 구간에 걸리면 바로 거절하고 캐시에 없는 요청만 실패.
// 최소 간격(기본 0.5초)만은 남은 시간만큼 기다림. 공연 세트리스트는 한 요청에서 여러 번 호출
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
        if (lastCallAt != null) {
            Duration remaining = properties.minInterval().minus(Duration.between(lastCallAt, now));
            if (!remaining.isNegative() && !remaining.isZero()) {
                sleep(remaining);
                now = clock.instant();
            }
        }
        usedToday++;
        lastCallAt = now;
        return true;
    }

    void sleep(Duration duration) {
        try {
            Thread.sleep(duration.toMillis());
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new IllegalStateException("setlist.fm 호출 대기 중 중단", e);
        }
    }

    public synchronized void pause() {
        pausedUntil = clock.instant().plus(properties.pauseAfterThrottle());
    }
}
