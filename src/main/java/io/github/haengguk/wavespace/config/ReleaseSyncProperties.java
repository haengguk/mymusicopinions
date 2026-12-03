package io.github.haengguk.wavespace.config;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.boot.context.properties.bind.DefaultValue;

// 신보 수집 설정. iTunes 호출 간격은 카탈로그 배치(itunesBatchCaller)와 공유
@ConfigurationProperties("app.catalog.releases")
public record ReleaseSyncProperties(
        // 발매일이 빈 기존 앨범 채우기의 실행당 lookup 호출 상한. 호출 하나가 최대 50개
        @DefaultValue("10") int backfillMaxCalls,
        // 스토어에서 찾지 못한 앨범의 재조회 간격
        @DefaultValue("7") int backfillRetryDays) {
}
