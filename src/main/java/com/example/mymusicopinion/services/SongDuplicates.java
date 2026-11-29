package com.example.mymusicopinion.services;

import com.example.mymusicopinion.models.Song;

import java.text.Normalizer;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.regex.Pattern;

// 싱글판과 앨범판처럼 iTunes 곡 번호만 다른 같은 곡을 하나로 묶는다.
final class SongDuplicates {

    private static final Pattern BRACKETED = Pattern.compile("[(\\[{（【].*?[)\\]}）】]");
    private static final Pattern NON_WORD = Pattern.compile("[^\\p{L}\\p{N}]+");

    // 대표 곡은 리뷰가 많은 쪽이고, 같으면 평균 평점이 높은 쪽, 그다음은 먼저 저장된 쪽이다.
    private static final Comparator<Song> REPRESENTATIVE_FIRST = Comparator
            .comparingInt(Song::getReviewCount).reversed()
            .thenComparing(Comparator.comparingDouble(Song::getAverageRating).reversed())
            .thenComparing(Song::getId, Comparator.nullsLast(Comparator.naturalOrder()));

    // 화면에 보이는 순서(평균 평점, 리뷰 수 순)로 다시 늘어놓는다.
    private static final Comparator<Song> DISPLAY_ORDER = Comparator
            .comparingDouble(Song::getAverageRating).reversed()
            .thenComparing(Comparator.comparingInt(Song::getReviewCount).reversed())
            .thenComparing(Song::getId, Comparator.nullsLast(Comparator.naturalOrder()));

    private SongDuplicates() {
    }

    static List<Song> representatives(List<Song> songs) {
        Map<String, Song> byKey = new LinkedHashMap<>();
        for (Song song : songs) {
            byKey.merge(keyOf(song), song,
                    (current, other) -> REPRESENTATIVE_FIRST.compare(other, current) < 0 ? other : current);
        }
        return byKey.values().stream().sorted(DISPLAY_ORDER).toList();
    }

    static String keyOf(Song song) {
        String title = normalize(song.getTitle());
        if (title.isEmpty()) {
            // 제목을 알 수 없는 곡은 서로 같은 곡으로 보지 않는다.
            return "id:" + song.getId();
        }
        return title + "\u0000" + normalize(song.getArtist());
    }

    // 대소문자, 공백, 기호, 괄호 안 부가 표기(예: "(Single Version)")를 무시한다.
    static String normalize(String text) {
        if (text == null) {
            return "";
        }
        String folded = Normalizer.normalize(text, Normalizer.Form.NFKC).toLowerCase(Locale.ROOT);
        String stripped = NON_WORD.matcher(BRACKETED.matcher(folded).replaceAll(" ")).replaceAll("");
        // 제목 전체가 괄호인 곡은 괄호 안을 그대로 쓴다.
        return stripped.isEmpty() ? NON_WORD.matcher(folded).replaceAll("") : stripped;
    }
}
