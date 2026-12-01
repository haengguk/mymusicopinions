package io.github.haengguk.wavespace.services.catalog;

import io.github.haengguk.wavespace.config.CatalogConfig;
import io.github.haengguk.wavespace.config.CatalogSyncProperties;
import io.github.haengguk.wavespace.config.SchedulingConfig;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.runner.ApplicationContextRunner;
import org.springframework.scheduling.annotation.ScheduledAnnotationBeanPostProcessor;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;

class CatalogSchedulerConfigurationTests {

    private final ApplicationContextRunner runner = new ApplicationContextRunner()
            .withUserConfiguration(CatalogConfig.class, CatalogScheduler.class)
            .withBean(CatalogSyncService.class, () -> mock(CatalogSyncService.class))
            .withBean(ArtistImageSyncService.class, () -> mock(ArtistImageSyncService.class));

    @Test
    void 설정이_없으면_배치와_스케줄링이_켜지지_않는다() {
        runner.run(context -> {
            assertThat(context).doesNotHaveBean(CatalogScheduler.class);
            assertThat(context).doesNotHaveBean(ScheduledAnnotationBeanPostProcessor.class);
        });
    }

    @Test
    void enabled가_false이면_배치가_켜지지_않는다() {
        runner.withPropertyValues("app.catalog.sync.enabled=false")
                .run(context -> assertThat(context).doesNotHaveBean(CatalogScheduler.class));
    }

    @Test
    void enabled가_true일_때만_스케줄러가_등록된다() {
        runner.withUserConfiguration(SchedulingConfig.class)
                .withPropertyValues("app.catalog.sync.enabled=true")
                .run(context -> {
                    assertThat(context).hasSingleBean(CatalogScheduler.class);
                    assertThat(context).hasSingleBean(ScheduledAnnotationBeanPostProcessor.class);
                });
    }

    @Test
    void 속성_기본값은_꺼짐과_KR_US이다() {
        runner.run(context -> {
            var properties = context.getBean(CatalogSyncProperties.class);
            assertThat(properties.enabled()).isFalse();
            assertThat(properties.countries()).containsExactly("KR", "US");
            assertThat(properties.minInterval()).isEqualTo(java.time.Duration.ofSeconds(3));
        });
    }
}
