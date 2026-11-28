package com.example.mymusicopinion.repositories;

import com.example.mymusicopinion.models.SongLike;
import com.example.mymusicopinion.models.Song;
import com.example.mymusicopinion.models.User;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface SongLikeRepository extends JpaRepository<SongLike, Long> {
    Optional<SongLike> findBySongAndUser(Song song, User user);

    boolean existsBySongIdAndUserId(Long songId, Long userId);

    void deleteBySongAndUser(Song song, User user);

    @EntityGraph(attributePaths = {"song"})
    List<SongLike> findByUserIdOrderByIdDesc(Long userId);

    long countBySongId(Long songId);
}
