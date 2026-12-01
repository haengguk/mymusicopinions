package io.github.haengguk.wavespace.repositories;

import io.github.haengguk.wavespace.models.ReviewTargetType;
import jakarta.persistence.EntityManager;
import jakarta.persistence.Query;
import org.springframework.stereotype.Repository;

import java.util.ArrayList;
import java.util.List;

// 순위 집계 전용. 점수 계산과 정렬, 상한을 DB에서 처리해 대상 수와 무관하게 쿼리 한 번으로 끝냄.
@Repository
public class RankingRepository {

    // 행이 없어도 전체 평균을 돌려주기 위해 overall을 기준으로 LEFT JOIN.
    // 전체 평균(C)은 필터와 무관하게 ACTIVE 대상의 삭제되지 않은 리뷰 전체의 평균.
    private static final String AGGREGATE_SQL = """
            WITH stats AS (
                SELECT r.%1$s AS target_id, COUNT(*) AS rating_count, SUM(r.rating_half) AS half_sum
                FROM reviews r
                JOIN %2$s t ON t.id = r.%1$s
                WHERE r.deleted_at IS NULL AND t.catalog_status = 'ACTIVE'
                GROUP BY r.%1$s
            ), overall AS (
                SELECT CAST(SUM(half_sum) AS double precision) / 2.0 / NULLIF(SUM(rating_count), 0) AS global_average
                FROM stats
            ), ranked AS (
                SELECT s.target_id, s.rating_count, s.half_sum,
                       (CAST(s.half_sum AS double precision) / 2.0 + :priorWeight * o.global_average)
                           / (s.rating_count + :priorWeight) AS score
                FROM stats s
                CROSS JOIN overall o
                JOIN %2$s t ON t.id = s.target_id
                WHERE s.rating_count >= :minRatings%3$s
                ORDER BY score DESC, s.rating_count DESC, s.target_id
                LIMIT :limit
            )
            SELECT o.global_average, r.target_id, r.rating_count, r.half_sum, r.score
            FROM overall o
            LEFT JOIN ranked r ON TRUE
            ORDER BY r.score DESC NULLS LAST, r.rating_count DESC, r.target_id
            """;

    private final EntityManager entityManager;

    public RankingRepository(EntityManager entityManager) {
        this.entityManager = entityManager;
    }

    public RankingAggregate aggregate(ReviewTargetType type, RankingFilter filter, int minRatings, int priorWeight,
            int limit) {
        String targetTable = type == ReviewTargetType.ALBUM ? "albums" : "songs";
        String targetColumn = type == ReviewTargetType.ALBUM ? "album_id" : "song_id";
        StringBuilder conditions = new StringBuilder();
        if (filter.yearFrom() != null) {
            conditions.append(" AND t.release_year BETWEEN :yearFrom AND :yearTo");
        }
        if (!filter.genreNames().isEmpty()) {
            conditions.append(" AND lower(t.genre) IN (:genreNames)");
        }

        Query query = entityManager.createNativeQuery(
                AGGREGATE_SQL.formatted(targetColumn, targetTable, conditions));
        query.setParameter("priorWeight", priorWeight);
        query.setParameter("minRatings", minRatings);
        query.setParameter("limit", limit);
        if (filter.yearFrom() != null) {
            query.setParameter("yearFrom", filter.yearFrom());
            query.setParameter("yearTo", filter.yearTo());
        }
        if (!filter.genreNames().isEmpty()) {
            query.setParameter("genreNames", filter.genreNames());
        }

        List<?> rows = query.getResultList();
        double globalAverage = 0.0;
        List<RankedTarget> targets = new ArrayList<>();
        for (Object row : rows) {
            Object[] columns = (Object[]) row;
            if (columns[0] != null) {
                globalAverage = ((Number) columns[0]).doubleValue();
            }
            if (columns[1] != null) {
                targets.add(new RankedTarget(((Number) columns[1]).longValue(), ((Number) columns[2]).longValue(),
                        ((Number) columns[3]).longValue(), ((Number) columns[4]).doubleValue()));
            }
        }
        return new RankingAggregate(globalAverage, targets);
    }

    // yearFrom이 null이면 연도 필터 없음. 장르 이름은 소문자로 비교
    public record RankingFilter(Integer yearFrom, Integer yearTo, List<String> genreNames) {
    }

    // halfSum은 반 별점 단위(0.5점 = 1) 합계. 반올림 전 평균 복원용
    public record RankedTarget(long targetId, long ratingCount, long halfSum, double score) {

        public double average() {
            return halfSum / 2.0 / ratingCount;
        }
    }

    public record RankingAggregate(double globalAverage, List<RankedTarget> targets) {
    }
}
