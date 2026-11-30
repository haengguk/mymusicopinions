package com.example.mymusicopinion.repositories;

import com.example.mymusicopinion.models.PreferredGenre;
import com.example.mymusicopinion.models.User;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByUsername(String username);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select u from User u where u.id = :id")
    Optional<User> findByIdForUpdate(@Param("id") Long id);

    // 겹치는 선호 장르 수 → 최근 곡 리뷰 수 → 최신 가입 순. 정렬과 limit을 DB에서 처리해 후보를 전부 읽지 않음.
    @Query(value = """
            SELECT u.id FROM users u
            WHERE u.id <> :viewerId AND u.deleted_at IS NULL
              AND NOT EXISTS (
                  SELECT 1 FROM follows f WHERE f.follower_id = :viewerId AND f.followee_id = u.id)
            ORDER BY
              (SELECT COUNT(*) FROM user_preferred_genres g
                WHERE g.user_id = u.id AND g.genre IN (:genres)) DESC,
              (SELECT COUNT(*) FROM reviews r
                WHERE r.user_id = u.id AND r.deleted_at IS NULL AND r.song_id IS NOT NULL
                  AND r.created_at >= :since) DESC,
              u.id DESC
            LIMIT :size
            """, nativeQuery = true)
    List<Long> findSuggestedUserIds(@Param("viewerId") Long viewerId, @Param("genres") Collection<String> genres,
            @Param("since") LocalDateTime since, @Param("size") int size);

    @Query("select u.id as userId, g as genre from User u join u.preferredGenres g where u.id in :userIds")
    List<UserGenre> findPreferredGenresByUserIds(@Param("userIds") Collection<Long> userIds);

    interface UserGenre {
        Long getUserId();

        PreferredGenre getGenre();
    }
}
