package io.github.haengguk.wavespace.services;

import io.github.haengguk.wavespace.config.RankingProperties;
import io.github.haengguk.wavespace.dto.RankingItemResponseDto;
import io.github.haengguk.wavespace.dto.RankingResponseDto;
import io.github.haengguk.wavespace.exceptions.BusinessException;
import io.github.haengguk.wavespace.exceptions.ErrorCode;
import io.github.haengguk.wavespace.models.PreferredGenre;
import io.github.haengguk.wavespace.models.RankingSort;
import io.github.haengguk.wavespace.models.ReviewTargetType;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class RankingService {

    public static final int DEFAULT_PAGE_SIZE = 50;

    private static final int MIN_YEAR = 1900;
    private static final int MAX_YEAR = 2100;
    private static final int DECADE_LENGTH = 10;

    private final RankingCalculator rankingCalculator;
    private final RankingProperties properties;

    public RankingService(RankingCalculator rankingCalculator, RankingProperties properties) {
        this.rankingCalculator = rankingCalculator;
        this.properties = properties;
    }

    // 조건 검증은 캐시 앞에서 끝내 잘못된 요청이 캐시 키와 집계 쿼리를 쓰지 않게 함.
    // 캐시에는 조건별 최대 100위 전체를 두고 페이지는 잘라서 응답.
    public RankingResponseDto getRankings(String type, String sort, Integer year, Integer decade, String genre,
            int page, int size) {
        RankingCondition condition = toCondition(type, sort, year, decade, genre);
        RankingSnapshot snapshot = rankingCalculator.calculate(condition);

        int pageSize = size < 1 ? DEFAULT_PAGE_SIZE : Math.min(size, RankingCalculator.MAX_RANK);
        long start = (long) Math.max(page, 0) * pageSize;
        List<RankingItemResponseDto> all = snapshot.items();
        List<RankingItemResponseDto> items = start >= all.size()
                ? List.of()
                : all.subList((int) start, (int) Math.min(start + pageSize, all.size()));
        return new RankingResponseDto(items, condition.sort().getCode(),
                rankingCalculator.minRatings(condition.sort()), properties.priorWeight(), snapshot.globalAverage());
    }

    private RankingCondition toCondition(String type, String sort, Integer year, Integer decade, String genre) {
        ReviewTargetType targetType = parseType(type);
        RankingSort rankingSort = parseSort(sort);
        if (year != null && decade != null) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "year와 decade는 함께 쓸 수 없습니다.");
        }
        Integer yearFrom = null;
        Integer yearTo = null;
        if (year != null) {
            requireYearInRange(year, "year");
            yearFrom = year;
            yearTo = year;
        } else if (decade != null) {
            requireYearInRange(decade, "decade");
            if (decade % DECADE_LENGTH != 0) {
                throw new BusinessException(ErrorCode.BAD_REQUEST, "decade는 10의 배수여야 합니다.");
            }
            yearFrom = decade;
            yearTo = decade + DECADE_LENGTH - 1;
        }
        return new RankingCondition(targetType, rankingSort, yearFrom, yearTo, parseGenre(genre));
    }

    private ReviewTargetType parseType(String type) {
        try {
            return ReviewTargetType.valueOf(type == null ? "" : type);
        } catch (IllegalArgumentException e) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "type은 ALBUM 또는 SONG이어야 합니다.");
        }
    }

    // 비어 있으면 평점 순
    private RankingSort parseSort(String sort) {
        if (sort == null || sort.isBlank()) {
            return RankingSort.RATING;
        }
        return RankingSort.findByCode(sort)
                .orElseThrow(() -> new BusinessException(ErrorCode.BAD_REQUEST,
                        "sort는 rating, popular, week 중 하나여야 합니다."));
    }

    private PreferredGenre parseGenre(String genre) {
        if (genre == null || genre.isBlank()) {
            return null;
        }
        return PreferredGenre.findByCode(genre)
                .orElseThrow(() -> new BusinessException(ErrorCode.BAD_REQUEST, "알 수 없는 장르입니다."));
    }

    private void requireYearInRange(int value, String name) {
        if (value < MIN_YEAR || value > MAX_YEAR) {
            throw new BusinessException(ErrorCode.BAD_REQUEST,
                    name + "는 " + MIN_YEAR + "부터 " + MAX_YEAR + " 사이여야 합니다.");
        }
    }
}
