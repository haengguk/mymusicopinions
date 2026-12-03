package io.github.haengguk.wavespace.services;

import io.github.haengguk.wavespace.repositories.UserDailyVisitRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.Clock;
import java.time.LocalDate;

// 03:40 메일 토큰 정리 뒤, 04:00 차트 동기화 앞. 공용 VM의 예약 작업 시각과 겹치지 않는 자리
@Slf4j
@Component
public class StatsRetentionJob {

    private final UserDailyVisitRepository visitRepository;
    private final Clock clock;
    private final int visitRetentionMonths;

    public StatsRetentionJob(
            UserDailyVisitRepository visitRepository,
            Clock clock,
            @Value("${app.admin.visit-retention-months:13}") int visitRetentionMonths) {
        if (visitRetentionMonths < 1) {
            throw new IllegalArgumentException("app.admin.visit-retention-months는 1 이상이어야 합니다.");
        }
        this.visitRepository = visitRepository;
        this.clock = clock;
        this.visitRetentionMonths = visitRetentionMonths;
    }

    @Scheduled(cron = "${app.admin.retention-cron:0 50 3 * * *}", zone = "Asia/Seoul")
    public void purge() {
        int removed = purgeVisits();
        log.info("보관 기간이 지난 방문 기록 {}건 정리", removed);
    }

    // 기준일 당일은 남김. 13개월이면 작년 같은 달 전체가 남는 최소치
    int purgeVisits() {
        LocalDate cutoff = LocalDate.now(clock).minusMonths(visitRetentionMonths);
        return visitRepository.deleteBefore(cutoff);
    }
}
