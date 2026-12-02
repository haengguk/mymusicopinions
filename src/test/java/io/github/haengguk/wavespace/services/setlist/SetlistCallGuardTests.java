package io.github.haengguk.wavespace.services.setlist;

import io.github.haengguk.wavespace.config.SetlistFmProperties;
import org.junit.jupiter.api.Test;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneId;

import static org.assertj.core.api.Assertions.assertThat;

class SetlistCallGuardTests {

    private static final ZoneId SEOUL = ZoneId.of("Asia/Seoul");

    private static final class MutableClock extends Clock {

        private Instant now;

        MutableClock(Instant now) {
            this.now = now;
        }

        void advance(Duration duration) {
            now = now.plus(duration);
        }

        @Override
        public ZoneId getZone() {
            return SEOUL;
        }

        @Override
        public Clock withZone(ZoneId zone) {
            return this;
        }

        @Override
        public Instant instant() {
            return now;
        }
    }

    // 한국 시간 2026-12-02 23:59:00
    private final MutableClock clock = new MutableClock(Instant.parse("2026-12-02T14:59:00Z"));

    private SetlistCallGuard guard(int dailyBudget) {
        return new SetlistCallGuard(new SetlistFmProperties("key", Duration.ofMillis(500), dailyBudget,
                Duration.ofMinutes(10)), clock);
    }

    @Test
    void 최소_간격_안의_호출은_기다리지_않고_거절한다() {
        SetlistCallGuard guard = guard(100);

        assertThat(guard.tryAcquire()).isTrue();
        clock.advance(Duration.ofMillis(200));
        assertThat(guard.tryAcquire()).isFalse();
        clock.advance(Duration.ofMillis(300));
        assertThat(guard.tryAcquire()).isTrue();
    }

    @Test
    void 일일_예산을_다_쓰면_한국_날짜가_바뀔_때까지_거절한다() {
        SetlistCallGuard guard = guard(2);

        assertThat(guard.tryAcquire()).isTrue();
        clock.advance(Duration.ofSeconds(1));
        assertThat(guard.tryAcquire()).isTrue();
        clock.advance(Duration.ofSeconds(1));
        assertThat(guard.tryAcquire()).isFalse();

        clock.advance(Duration.ofMinutes(1));
        assertThat(guard.tryAcquire()).isTrue();
    }

    @Test
    void 호출_제한을_받은_뒤에는_정지_시간_동안_거절한다() {
        SetlistCallGuard guard = guard(100);
        guard.pause();

        clock.advance(Duration.ofMinutes(9));
        assertThat(guard.tryAcquire()).isFalse();
        clock.advance(Duration.ofMinutes(1));
        assertThat(guard.tryAcquire()).isTrue();
    }
}
