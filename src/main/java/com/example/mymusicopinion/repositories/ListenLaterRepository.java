package com.example.mymusicopinion.repositories;

import com.example.mymusicopinion.models.Favorite;
import com.example.mymusicopinion.models.Song;
import com.example.mymusicopinion.models.User;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface FavoriteRepository extends JpaRepository<Favorite, Long> {
    Optional<Favorite> findBySongAndUser(Song song, User user);

    boolean existsBySongIdAndUserId(Long songId, Long userId);

    void deleteBySongAndUser(Song song, User user);

    List<Favorite> findByUser(User user);

    @EntityGraph(attributePaths = {"song"})
    List<Favorite> findByUserIdOrderByIdDesc(Long userId);

    @Modifying(flushAutomatically = true)
    @Query("delete from Favorite f where f.user.id = :userId")
    void deleteAllByUserId(@Param("userId") Long userId);
}
