package com.example.mymusicopinion.repositories;

import com.example.mymusicopinion.dto.GenreCountResponseDto;
import com.example.mymusicopinion.models.Song;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import jakarta.persistence.LockModeType;

import java.util.List;
import java.util.Optional;

public interface SongRepository extends JpaRepository<Song, Long> {
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select song from Song song where song.id = :id")
    Optional<Song> findByIdForUpdate(@Param("id") Long id);

    Page<Song> findByTitleContainingIgnoreCase(String title, Pageable pageable);

    Page<Song> findByArtistContainingIgnoreCase(String Artist, Pageable pageable);

    Page<Song> findByGenreIgnoreCase(String Genre, Pageable pageable);

    // 장르 검색이 대소문자를 구분하지 않으므로 같은 기준으로 묶고, 표시 이름은 가장 앞선 표기 하나를 쓴다.
    @Query("""
            select new com.example.mymusicopinion.dto.GenreCountResponseDto(min(song.genre), count(song))
            from Song song
            where song.genre is not null and song.genre <> ''
            group by lower(song.genre)
            order by count(song) desc, min(song.genre)
            """)
    List<GenreCountResponseDto> findGenreCounts(Pageable pageable);

    Optional<Song> findByItunesTrackId(Long itunesTrackId);

    List<Song> findByItunesTrackIdIn(List<Long> itunesTrackIds);

    Page<Song> findByReviewCountGreaterThan(int count, Pageable pageable);

    List<Song> findTop10ByArtistContainingIgnoreCaseOrderByAverageRatingDesc(String artist);
}
