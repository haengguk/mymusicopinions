package io.github.haengguk.wavespace.dto;

import java.util.List;

// minRatings와 priorWeight는 화면 도움말용 설정값, globalAverage는 같은 종류 전체 평균
public record RankingResponseDto(
        List<RankingItemResponseDto> items,
        int minRatings,
        int priorWeight,
        double globalAverage) {
}
