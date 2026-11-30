package com.example.mymusicopinion.repositories;

import com.example.mymusicopinion.models.PostComment;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import jakarta.persistence.LockModeType;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

// 삭제 표시된 댓글은 조회 메서드마다 deletedAt 조건으로 제외한다.
public interface PostCommentRepository extends JpaRepository<PostComment, Long> {
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select comment from PostComment comment where comment.id = :id and comment.deletedAt is null")
    Optional<PostComment> findByIdForUpdate(@Param("id") Long id);

    Optional<PostComment> findByIdAndDeletedAtIsNull(Long id);

    List<PostComment> findByPostIdAndDeletedAtIsNull(Long postId);

    List<PostComment> findByIdInAndDeletedAtIsNull(Collection<Long> ids);

    @EntityGraph(attributePaths = {"user"})
    Page<PostComment> findByPostIdAndDeletedAtIsNull(Long postId, Pageable pageable);
}
