package com.example.mymusicopinion.repositories;

import com.example.mymusicopinion.models.MusicListComment;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

// 삭제 표시된 댓글은 조회 메서드마다 deletedAt 조건으로 제외
public interface MusicListCommentRepository extends JpaRepository<MusicListComment, Long> {

    @EntityGraph(attributePaths = {"list"})
    Optional<MusicListComment> findByIdAndDeletedAtIsNull(Long id);

    @EntityGraph(attributePaths = {"user"})
    Page<MusicListComment> findByListIdAndDeletedAtIsNull(Long listId, Pageable pageable);

    List<MusicListComment> findByIdInAndDeletedAtIsNull(Collection<Long> ids);
}
