package io.github.haengguk.wavespace.repositories;

import io.github.haengguk.wavespace.models.RefreshToken;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.Optional;
import java.util.UUID;

public interface RefreshTokenRepository extends JpaRepository<RefreshToken, Long> {

    // 같은 토큰으로 동시에 들어온 갱신 요청을 직렬화. 뒤따르는 요청은 회전된 행을 보고 유예 경로를 탐
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select t from RefreshToken t where t.tokenHash = :tokenHash")
    Optional<RefreshToken> findByTokenHashForUpdate(@Param("tokenHash") String tokenHash);

    Optional<RefreshToken> findByTokenHash(String tokenHash);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("update RefreshToken t set t.revokedAt = :now where t.familyId = :familyId and t.revokedAt is null")
    int revokeFamily(@Param("familyId") UUID familyId, @Param("now") LocalDateTime now);

    // 비밀번호 변경·탈퇴 트랜잭션 안에서 호출되므로 영속성 컨텍스트 비우기 금지 (사용자 엔티티가 준영속이 되어 지연 로딩 실패)
    @Modifying(flushAutomatically = true)
    @Query("update RefreshToken t set t.revokedAt = :now where t.userId = :userId and t.revokedAt is null")
    int revokeAllByUserId(@Param("userId") Long userId, @Param("now") LocalDateTime now);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("""
            delete from RefreshToken t
            where t.expiresAt < :now or t.revokedAt < :staleBefore or t.rotatedAt < :staleBefore
            """)
    int deleteStale(@Param("now") LocalDateTime now, @Param("staleBefore") LocalDateTime staleBefore);
}
