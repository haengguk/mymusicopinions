package io.github.haengguk.wavespace.services.jobs;

import io.github.haengguk.wavespace.config.CatalogSyncProperties;
import io.github.haengguk.wavespace.config.ClockConfig;
import io.github.haengguk.wavespace.config.ConcertSyncProperties;
import io.github.haengguk.wavespace.config.ReleaseSyncProperties;
import io.github.haengguk.wavespace.models.Job;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.support.CronExpression;
import org.springframework.stereotype.Component;

import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.util.EnumMap;
import java.util.Map;

// @Scheduled와 같은 설정값·기본값을 읽어 화면의 예약 시각이 실제 등록과 어긋나지 않게 함
@Component
public class JobSchedules {

    // 정리 작업의 @Scheduled zone과 같은 값
    private static final ZoneId CLEANUP_ZONE = ZoneId.of("Asia/Seoul");
    private static final String CATALOG_OFF = "이 서버에서는 카탈로그 동기화가 꺼져 있습니다(app.catalog.sync.enabled).";
    private static final String RELEASES_OFF = "이 서버에서는 신보 수집이 꺼져 있습니다(app.catalog.releases.enabled).";
    private static final String CONCERT_OFF = "이 서버에서는 공연 동기화가 꺼져 있습니다(app.concert.sync.enabled).";

    public record JobSchedule(String cron, ZoneId zone, boolean enabled, String disabledReason) {

        static JobSchedule on(String cron, ZoneId zone) {
            return new JobSchedule(cron, zone, true, null);
        }

        static JobSchedule of(String cron, ZoneId zone, String disabledReason) {
            return new JobSchedule(cron, zone, disabledReason == null, disabledReason);
        }

        // 다음 실행 시각을 서비스 시간대(한국)로. 꺼져 있으면 null
        public LocalDateTime nextRunAt(LocalDateTime now) {
            if (!enabled) {
                return null;
            }
            ZonedDateTime next = CronExpression.parse(cron)
                    .next(now.atZone(ClockConfig.SERVICE_ZONE).withZoneSameInstant(zone));
            return next == null ? null : next.withZoneSameInstant(ClockConfig.SERVICE_ZONE).toLocalDateTime();
        }

        // "초 분 시 * * *"만 "매일 HH:MM"으로, 나머지는 식 그대로
        public String label() {
            String[] fields = cron.trim().split("\s+");
            if (fields.length == 6 && "0".equals(fields[0]) && isNumber(fields[1]) && isNumber(fields[2])
                    && "*".equals(fields[3]) && "*".equals(fields[4]) && "*".equals(fields[5])) {
                return "매일 %02d:%02d".formatted(Integer.parseInt(fields[2]), Integer.parseInt(fields[1]));
            }
            return cron;
        }

        private static boolean isNumber(String field) {
            return field.chars().allMatch(Character::isDigit) && !field.isEmpty();
        }
    }

    private final Map<Job, JobSchedule> schedules = new EnumMap<>(Job.class);

    public JobSchedules(
            CatalogSyncProperties catalog,
            ReleaseSyncProperties releases,
            ConcertSyncProperties concert,
            @Value("${app.auth.cleanup-cron:0 20 3 * * *}") String refreshTokenCron,
            @Value("${app.mail.token-cleanup-cron:0 40 3 * * *}") String emailTokenCron,
            @Value("${app.admin.retention-cron:0 50 3 * * *}") String retentionCron) {
        ZoneId catalogZone = ZoneId.of(catalog.zone());
        String catalogOff = catalog.enabled() ? null : CATALOG_OFF;
        schedules.put(Job.CHART_SYNC, JobSchedule.of(catalog.chartCron(), catalogZone, catalogOff));
        schedules.put(Job.CATALOG_REVALIDATE, JobSchedule.of(catalog.revalidateCron(), catalogZone, catalogOff));
        schedules.put(Job.RELEASE_SYNC, JobSchedule.of(releases.cron(), catalogZone,
                catalogOff != null ? catalogOff : releases.enabled() ? null : RELEASES_OFF));
        schedules.put(Job.ARTIST_IMAGE_SYNC, JobSchedule.of(catalog.artistImageCron(), catalogZone, catalogOff));
        schedules.put(Job.CONCERT_SYNC, JobSchedule.of(concert.cron(), ZoneId.of(concert.zone()),
                concert.enabled() ? null : CONCERT_OFF));
        schedules.put(Job.REFRESH_TOKEN_CLEANUP, JobSchedule.on(refreshTokenCron, CLEANUP_ZONE));
        schedules.put(Job.EMAIL_TOKEN_CLEANUP, JobSchedule.on(emailTokenCron, CLEANUP_ZONE));
        schedules.put(Job.STATS_RETENTION, JobSchedule.on(retentionCron, CLEANUP_ZONE));
    }

    public JobSchedule of(Job job) {
        return schedules.get(job);
    }
}
