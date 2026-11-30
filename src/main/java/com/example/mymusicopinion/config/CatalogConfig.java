package com.example.mymusicopinion.config;

import com.example.mymusicopinion.services.catalog.ThrottledCaller;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableScheduling;

@Configuration
@EnableConfigurationProperties({CatalogSyncProperties.class, WikimediaProperties.class})
public class CatalogConfig {

    public static final String CHART_FEED_CALLER = "chartFeedCaller";
    public static final String ITUNES_BATCH_CALLER = "itunesBatchCaller";
    public static final String WIKIMEDIA_CALLER = "wikimediaCaller";

    @Bean(CHART_FEED_CALLER)
    public ThrottledCaller chartFeedCaller(CatalogSyncProperties properties) {
        return caller("Apple 차트 피드", properties);
    }

    @Bean(ITUNES_BATCH_CALLER)
    public ThrottledCaller itunesBatchCaller(CatalogSyncProperties properties) {
        return caller("iTunes 배치", properties);
    }

    @Bean(WIKIMEDIA_CALLER)
    public ThrottledCaller wikimediaCaller(WikimediaProperties properties) {
        return new ThrottledCaller("위키미디어", properties.minInterval(), properties.baseBackoff(),
                properties.maxRetries(), properties.maxWait());
    }

    private ThrottledCaller caller(String name, CatalogSyncProperties properties) {
        return new ThrottledCaller(name, properties.minInterval(), properties.baseBackoff(),
                properties.maxRetries(), properties.maxWait());
    }

    // 스케줄 실행은 배치를 켠 환경에서만 활성화한다.
    @Configuration
    @EnableScheduling
    @ConditionalOnProperty(name = "app.catalog.sync.enabled", havingValue = "true")
    static class SchedulingConfig {
    }
}
