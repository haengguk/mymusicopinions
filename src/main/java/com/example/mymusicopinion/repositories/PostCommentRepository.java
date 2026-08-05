package com.example.mymusicopinion.repositories;

import com.example.mymusicopinion.models.PostComment;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import jakarta.persistence.LockModeType;

import java.util.Optional;

import java.util.List;

public interface PostCommentRepository extends JpaRepository<PostComment, Long> {
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select comment from PostComment comment where comment.id = :id")
    Optional<PostComment> findByIdForUpdate(@Param("id") Long id);


    List<PostComment> findByPostId(Long postId);
    Page<PostComment> findByPostId(Long postId, Pageable pageable);

}
