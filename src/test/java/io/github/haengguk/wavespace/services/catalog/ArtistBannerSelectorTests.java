package io.github.haengguk.wavespace.services.catalog;

import io.github.haengguk.wavespace.services.catalog.WikimediaClient.CommonsFile;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

class ArtistBannerSelectorTests {

    private static CommonsFile file(String name, int width, int height) {
        return new CommonsFile(name, "김사진", "CC BY-SA 4.0", "https://creativecommons.org/licenses/by-sa/4.0",
                width, height, "image/jpeg");
    }

    @Test
    void 세로_사진_작은_사진_비사진_파일_비허용_라이선스는_후보에서_뺀다() {
        List<CommonsFile> candidates = List.of(
                file("Portrait.jpg", 1200, 1800),
                file("Small wide.jpg", 900, 500),
                file("Too wide panorama.jpg", 4000, 1000),
                file("Band logo.png", 2000, 1000),
                file("Album cover wide.jpg", 2000, 1000),
                new CommonsFile("NC.jpg", "작가", "CC BY-NC 4.0", "", 2000, 1000, "image/jpeg"),
                new CommonsFile("No author.jpg", "", "CC BY 4.0", "", 2000, 1000, "image/jpeg"),
                new CommonsFile("Vector.svg", "작가", "CC BY 4.0", "", 2000, 1000, "image/svg+xml"));

        assertThat(ArtistBannerSelector.select(candidates, null, null)).isEmpty();
    }

    @Test
    void 카메라_원본_4대3_가로_사진은_후보지만_그보다_좁으면_뺀다() {
        CommonsFile fourByThree = file("Concert 1.jpg", 3456, 2592);
        CommonsFile narrower = file("Concert 2.jpg", 2500, 2000);

        assertThat(ArtistBannerSelector.select(List.of(narrower), null, null)).isEmpty();
        assertThat(ArtistBannerSelector.select(List.of(narrower, fourByThree), null, null)).contains(fourByThree);
    }

    @Test
    void 작성자를_몰라도_CC0_가로_사진은_쓴다() {
        CommonsFile free = new CommonsFile("Free.jpg", "", "CC0", "", 2000, 1000, "image/jpeg");

        assertThat(ArtistBannerSelector.select(List.of(free), null, null)).contains(free);
    }

    @Test
    void 프로필과_다른_파일_이상적_비율_고해상도_공연_사진을_우선한다() {
        CommonsFile profile = file("Singer 2020.jpg", 2400, 1200);
        CommonsFile narrow = file("Singer 2019.jpg", 1400, 1000);
        CommonsFile stage = file("Singer live in Seoul.jpg", 2400, 1200);
        CommonsFile plain = file("Singer 2018.jpg", 2400, 1200);

        assertThat(ArtistBannerSelector.select(List.of(profile, narrow, plain, stage), "Singer_2020.jpg", null))
                .contains(stage);
        assertThat(ArtistBannerSelector.score(profile, "Singer 2020.jpg", null))
                .isLessThan(ArtistBannerSelector.score(plain, "Singer 2020.jpg", null));
    }

    @Test
    void 위키데이터_페이지_배너로_지정된_파일에_가점을_준다() {
        CommonsFile banner = file("Page banner.jpg", 1400, 600);
        CommonsFile wide = file("Concert.jpg", 2400, 1200);

        assertThat(ArtistBannerSelector.select(List.of(wide, banner), null, "page banner.jpg")).contains(banner);
    }

    @Test
    void 점수가_같으면_넓은_사진_그다음_파일_이름_순으로_늘_같은_결과다() {
        CommonsFile b = file("B.jpg", 2000, 1000);
        CommonsFile a = file("A.jpg", 2000, 1000);
        CommonsFile wider = file("C.jpg", 2200, 1100);

        assertThat(ArtistBannerSelector.select(List.of(b, a), null, null)).contains(a);
        assertThat(ArtistBannerSelector.select(List.of(b, a, wider), null, null)).contains(wider);
    }
}
