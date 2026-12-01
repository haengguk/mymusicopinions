package io.github.haengguk.wavespace.repositories;

import io.github.haengguk.wavespace.models.Album;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface AlbumRepository extends JpaRepository<Album, Long> {

    Optional<Album> findByItunesCollectionId(Long itunesCollectionId);

    List<Album> findByItunesCollectionIdIn(Collection<Long> itunesCollectionIds);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select album from Album album where album.id = :id")
    Optional<Album> findByIdForUpdate(@Param("id") Long id);
}
