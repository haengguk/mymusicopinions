package io.github.haengguk.wavespace.services;

import java.util.Locale;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

// 링크 미리보기 문구 조립용 순수 함수 모음
final class OgText {

    private static final Pattern WHITESPACE = Pattern.compile("[\\s\\p{Cntrl}]+");
    private static final Pattern APPLE_COVER_SIZE = Pattern.compile("/\\d+x\\d+bb(\\.[A-Za-z0-9]+)$");
    private static final String ELLIPSIS = "…";
    static final String SEPARATOR = " · ";

    private OgText() {
    }

    // 줄바꿈·연속 공백을 한 칸으로 줄이고 앞뒤를 정리. null은 빈 문자열
    static String clean(String text) {
        return text == null ? "" : WHITESPACE.matcher(text).replaceAll(" ").trim();
    }

    // 글자 수는 코드 포인트 기준이라 이모지가 중간에 잘리지 않음
    static String truncate(String text, int maxCodePoints) {
        String cleaned = clean(text);
        if (cleaned.codePointCount(0, cleaned.length()) <= maxCodePoints) {
            return cleaned;
        }
        int end = cleaned.offsetByCodePoints(0, maxCodePoints);
        return cleaned.substring(0, end).stripTrailing() + ELLIPSIS;
    }

    static String stars(double average) {
        return "★ " + String.format(Locale.ROOT, "%.1f", average);
    }

    // 평가가 없으면 별점 대신 안내 문구
    static String ratingSummary(int reviewCount, double average) {
        return reviewCount == 0 ? "아직 평가가 없어요" : stars(average) + " (평가 " + reviewCount + ")";
    }

    // Apple CDN의 100x100bb 주소를 600x600bb로 치환. 자체 복사·변형 없이 CDN이 주는 크기만 사용
    static String cover600(String imageUrl) {
        if (imageUrl == null || imageUrl.isBlank()) {
            return null;
        }
        Matcher matcher = APPLE_COVER_SIZE.matcher(imageUrl);
        return matcher.find() ? matcher.replaceFirst("/600x600bb$1") : imageUrl;
    }
}
