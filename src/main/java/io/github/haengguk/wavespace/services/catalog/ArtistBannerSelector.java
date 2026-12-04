package io.github.haengguk.wavespace.services.catalog;

import io.github.haengguk.wavespace.services.catalog.WikimediaClient.CommonsFile;

import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.Set;
import java.util.regex.Pattern;

// 위키미디어 공용 분류 사진 가운데 머리말 배경으로 쓸 가로 사진 한 장 선별. 외부 호출 없는 점수 계산만
public final class ArtistBannerSelector {

    static final int MIN_WIDTH = 1000;
    static final int MIN_HEIGHT = 400;
    // 카메라 원본 4:3(1.333) 가로 사진까지 후보. 띠 비율로 잘려도 초점 위치로 인물 유지
    static final double MIN_RATIO = 1.3;
    static final double MAX_RATIO = 3.5;
    private static final Set<String> PHOTO_MIMES = Set.of("image/jpeg", "image/png");
    // 로고·서명·음반 사진처럼 인물 사진이 아닌 파일
    private static final Pattern NON_PHOTO = Pattern.compile(
            "logo|signature|autograph|wordmark|cover|album|poster|ticket|vinyl|disc|flag|icon|diagram");
    private static final Pattern STAGE = Pattern.compile("concert|live|stage|perform|festival|tour|공연|무대|콘서트");

    private ArtistBannerSelector() {
    }

    // 점수가 같으면 더 넓은 사진, 그다음 파일 이름 순으로 늘 같은 결과
    public static Optional<CommonsFile> select(List<CommonsFile> candidates, String profileFile, String pageBanner) {
        return candidates.stream()
                .filter(ArtistBannerSelector::isEligible)
                .max(Comparator.comparingInt((CommonsFile file) -> score(file, profileFile, pageBanner))
                        .thenComparingInt(CommonsFile::width)
                        .thenComparing(CommonsFile::fileName, Comparator.reverseOrder()));
    }

    static boolean isEligible(CommonsFile file) {
        if (!ImageLicensePolicy.isUsable(file.licenseName(), file.author())) {
            return false;
        }
        if (!PHOTO_MIMES.contains(file.mime()) || file.width() < MIN_WIDTH || file.height() < MIN_HEIGHT) {
            return false;
        }
        double ratio = (double) file.width() / file.height();
        return ratio >= MIN_RATIO && ratio <= MAX_RATIO && !NON_PHOTO.matcher(lowerName(file)).find();
    }

    static int score(CommonsFile file, String profileFile, String pageBanner) {
        int score = 0;
        if (!sameFile(file.fileName(), profileFile)) {
            score += 40;
        }
        if (sameFile(file.fileName(), pageBanner)) {
            score += 35;
        }
        double ratio = (double) file.width() / file.height();
        score += ratio >= 1.6 && ratio <= 2.5 ? 30 : 10;
        if (file.width() >= 1600) {
            score += 20;
        }
        if (STAGE.matcher(lowerName(file)).find()) {
            score += 10;
        }
        return score;
    }

    // 위키데이터 값은 밑줄 대신 공백을 쓰고 첫 글자 대소문자가 섞여 들어옴
    private static boolean sameFile(String a, String b) {
        if (a == null || b == null) {
            return false;
        }
        return normalizeName(a).equals(normalizeName(b));
    }

    private static String normalizeName(String name) {
        String spaced = name.replace('_', ' ').trim();
        return spaced.isEmpty() ? spaced : Character.toUpperCase(spaced.charAt(0)) + spaced.substring(1);
    }

    private static String lowerName(CommonsFile file) {
        return file.fileName().toLowerCase(Locale.ROOT);
    }
}
