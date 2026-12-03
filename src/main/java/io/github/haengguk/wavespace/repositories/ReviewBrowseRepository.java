package io.github.haengguk.wavespace.repositories;

import io.github.haengguk.wavespace.models.Review;
import io.github.haengguk.wavespace.models.ReviewOrder;
import io.github.haengguk.wavespace.models.ReviewSubjectType;
import jakarta.persistence.EntityManager;
import jakarta.persistence.TypedQuery;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.support.PageableExecutionUtils;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;

// 리뷰 둘러보기 목록. 조건 조합마다 메서드를 늘리지 않도록 JPQL을 조건부로 조립
@Repository
public class ReviewBrowseRepository {

    // 곡 리뷰의 발매 연도는 곡 값, 모르면(0) 같은 iTunes 앨범의 값. 앨범 리뷰는 앨범 값.
    // 아티스트 리뷰는 연도·장르가 없어 두 조건이 있으면 빠짐
    private static final String RELEASE_YEAR = "coalesce(a.releaseYear, nullif(s.releaseYear, 0), sa.releaseYear)";

    private final EntityManager entityManager;

    public ReviewBrowseRepository(EntityManager entityManager) {
        this.entityManager = entityManager;
    }

    // 작성자·대상은 같은 쿼리로 읽어 N+1 방지. 모두 단일 연관이라 페이지 자르기는 DB에서 처리
    public Page<Review> browse(ReviewBrowseFilter filter, ReviewOrder order, Pageable pageable) {
        String where = whereClause(filter);
        TypedQuery<Review> query = entityManager.createQuery(
                "select r from Review r left join fetch r.user left join fetch r.song s left join fetch r.album a"
                        + " left join fetch r.artist"
                        + yearJoin(filter) + where + " order by " + orderClause(order), Review.class);
        bind(query, filter);
        query.setFirstResult((int) pageable.getOffset());
        query.setMaxResults(pageable.getPageSize());
        List<Review> content = query.getResultList();

        return PageableExecutionUtils.getPage(content, pageable, () -> {
            TypedQuery<Long> count = entityManager.createQuery(
                    "select count(r) from Review r left join r.song s left join r.album a"
                            + yearJoin(filter) + where, Long.class);
            bind(count, filter);
            return count.getSingleResult();
        });
    }

    // 별점만 남긴 리뷰는 빈 카드가 되므로 본문이 있는 리뷰만
    private String whereClause(ReviewBrowseFilter filter) {
        StringBuilder where = new StringBuilder(
                " where r.deletedAt is null and r.comment is not null and trim(r.comment) <> ''");
        if (filter.type() != null) {
            where.append(switch (filter.type()) {
                case SONG -> " and r.song is not null";
                case ALBUM -> " and r.album is not null";
                case ARTIST -> " and r.artist is not null";
            });
        }
        if (!filter.genreNames().isEmpty()) {
            where.append(" and lower(coalesce(a.genre, s.genre)) in :genreNames");
        }
        if (filter.yearFrom() != null) {
            where.append(" and ").append(RELEASE_YEAR).append(" between :yearFrom and :yearTo");
        }
        if (filter.createdFrom() != null) {
            where.append(" and r.createdAt >= :createdFrom");
        }
        return where.toString();
    }

    // 앨범 연결은 연도 조건이 있을 때만. itunes_collection_id가 유일해 행이 늘지 않음
    private String yearJoin(ReviewBrowseFilter filter) {
        return filter.yearFrom() == null
                ? ""
                : " left join Album sa on sa.itunesCollectionId = s.itunesCollectionId";
    }

    // 마지막은 id로 순서 고정. 같은 값이 많아도 페이지 사이에 행이 겹치거나 빠지지 않음
    private String orderClause(ReviewOrder order) {
        return switch (order) {
            case POPULAR, WEEK -> "r.likeCount desc, r.commentCount desc, r.id desc";
            case LATEST -> "r.createdAt desc, r.id desc";
            case OLDEST -> "r.createdAt asc, r.id asc";
            case HIGHEST -> "r.ratingHalf desc, r.likeCount desc, r.id desc";
            case LOWEST -> "r.ratingHalf asc, r.likeCount desc, r.id desc";
        };
    }

    private void bind(TypedQuery<?> query, ReviewBrowseFilter filter) {
        if (!filter.genreNames().isEmpty()) {
            query.setParameter("genreNames", filter.genreNames());
        }
        if (filter.yearFrom() != null) {
            query.setParameter("yearFrom", filter.yearFrom());
            query.setParameter("yearTo", filter.yearTo());
        }
        if (filter.createdFrom() != null) {
            query.setParameter("createdFrom", filter.createdFrom());
        }
    }

    // type이 null이면 모든 대상, yearFrom이 null이면 연도 조건 없음, createdFrom이 null이면 전체 기간.
    // 장르 이름은 소문자
    public record ReviewBrowseFilter(ReviewSubjectType type, List<String> genreNames, Integer yearFrom, Integer yearTo,
            LocalDateTime createdFrom) {
    }
}
