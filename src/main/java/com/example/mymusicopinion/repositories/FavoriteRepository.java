package com.example.mymusicopinion.repositories;

import com.example.mymusicopinion.models.Favorite;
import com.example.mymusicopinion.models.Song;
import com.example.mymusicopinion.models.User;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;
import java.util.List;

public interface FavoriteRepository extends JpaRepository<Favorite, Long> {
    Optional<Favorite> findBySongAndUser(Song song, User user);

    boolean existsBySongIdAndUserId(Long songId, Long userId);

    void deleteBySongAndUser(Song song, User user);

    List<Favorite> findByUser(User user);

    @EntityGraph(attributePaths = {"song"})
    List<Favorite> findByUserIdOrderByIdDesc(Long userId);
}
