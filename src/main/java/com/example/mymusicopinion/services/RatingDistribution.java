package com.example.mymusicopinion.services;

import com.example.mymusicopinion.repositories.RatingCount;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

// 곡 평점 요약과 내 평점 통계가 같은 집계 규칙을 쓰도록 모은다.
record RatingDistribution(Map<Integer, Long> counts, long total, double average) {

    private static final int MIN_RATING = 1;
    private static final int MAX_RATING = 5;

    static RatingDistribution from(List<RatingCount> rows) {
        Map<Integer, Long> counts = new LinkedHashMap<>();
        for (int rating = MIN_RATING; rating <= MAX_RATING; rating++) {
            counts.put(rating, 0L);
        }
        rows.forEach(row -> counts.put((int) row.rating(), row.count()));

        long total = counts.values().stream().mapToLong(Long::longValue).sum();
        long ratingSum = counts.entrySet().stream().mapToLong(entry -> entry.getKey() * entry.getValue()).sum();
        double average = total == 0 ? 0.0 : Math.round((double) ratingSum / total * 10.0) / 10.0;
        return new RatingDistribution(counts, total, average);
    }
}
