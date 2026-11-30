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

import java.util.Collection;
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

    @Query(value = """
            select song from Song song
            where lower(song.genre) in :genres
            order by song.reviewCount desc, song.averageRating desc, song.id desc
            """,
            countQuery = "select count(song) from Song song where lower(song.genre) in :genres")
    Page<Song> findPopularByGenres(@Param("genres") Collection<String> genres, Pageable pageable);

    @Query("""
            select song from Song song
            order by song.reviewCount desc, song.averageRating desc, song.id desc
            """)
    List<Song> findPopular(Pageable pageable);

    @Query("""
            select song from Song song
            where song.id not in :excludedIds
            order by song.reviewCount desc, song.averageRating desc, song.id desc
            """)
    List<Song> findPopularExcluding(@Param("excludedIds") Collection<Long> excludedIds, Pageable pageable);

    Optional<Song> findByItunesTrackId(Long itunesTrackId);

    List<Song> findByItunesTrackIdIn(List<Long> itunesTrackIds);

    Page<Song> findByReviewCountGreaterThan(int count, Pageable pageable);

    List<Song> findTop50ByArtistContainingIgnoreCaseOrderByAverageRatingDescReviewCountDescIdAsc(String artist);

    List<Song> findByArtistContainingIgnoreCaseAndReviewCountGreaterThan(String artist, int reviewCount);

    // 로그인 사용자가 이미 평가한 곡을 빼는 인기 곡 조회. 삭제된 리뷰는 평가로 보지 않는다.
    @Query("""
            select song from Song song
            where not exists (
                select 1 from Review review
                where review.song = song and review.user.id = :userId and review.deletedAt is null)
            order by song.reviewCount desc, song.averageRating desc, song.id desc
            """)
    List<Song> findPopularNotReviewedBy(@Param("userId") Long userId, Pageable pageable);

    @Query("""
            select count(song) from Song song
            where not exists (
                select 1 from Review review
                where review.song = song and review.user.id = :userId and review.deletedAt is null)
            """)
    long countNotReviewedBy(@Param("userId") Long userId);

    @Query(value = """
            select song from Song song
            where lower(song.genre) in :genres
              and not exists (
                select 1 from Review review
                where review.song = song and review.user.id = :userId and review.deletedAt is null)
            order by song.reviewCount desc, song.averageRating desc, song.id desc
            """,
            countQuery = """
            select count(song) from Song song
            where lower(song.genre) in :genres
              and not exists (
                select 1 from Review review
                where review.song = song and review.user.id = :userId and review.deletedAt is null)
            """)
    Page<Song> findPopularByGenresNotReviewedBy(@Param("genres") Collection<String> genres,
            @Param("userId") Long userId, Pageable pageable);

    @Query("""
            select song from Song song
            where song.id not in :excludedIds
              and not exists (
                select 1 from Review review
                where review.song = song and review.user.id = :userId and review.deletedAt is null)
            order by song.reviewCount desc, song.averageRating desc, song.id desc
            """)
    List<Song> findPopularExcludingNotReviewedBy(@Param("excludedIds") Collection<Long> excludedIds,
            @Param("userId") Long userId, Pageable pageable);
}
