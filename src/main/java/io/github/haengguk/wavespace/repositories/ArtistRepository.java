package io.github.haengguk.wavespace.repositories;

import io.github.haengguk.wavespace.dto.ArtistSeed;
import io.github.haengguk.wavespace.models.Artist;
import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface ArtistRepository extends JpaRepository<Artist, Long> {

    Optional<Artist> findByItunesArtistId(Long itunesArtistId);

    // 아티스트 리뷰 작성·수정·삭제를 같은 아티스트 안에서 줄 세우는 잠금
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select artist from Artist artist where artist.id = :id")
    Optional<Artist> findByIdForUpdate(@Param("id") Long id);

    // iTunes 아티스트 두 개가 같은 MBID일 수 있어 목록
    List<Artist> findByMusicbrainzId(String musicbrainzId);

    // 저장된 곡 가운데 artists에 없는 아티스트. 이름은 곡에 적힌 표기 중 가장 앞선 것을 쓴다.
    @Query("""
            select new io.github.haengguk.wavespace.dto.ArtistSeed(song.itunesArtistId, min(song.artist))
            from Song song
            where song.itunesArtistId is not null
              and song.artist is not null
              and song.catalogStatus <> REMOVED
              and not exists (select 1 from Artist known where known.itunesArtistId = song.itunesArtistId)
            group by song.itunesArtistId
            order by song.itunesArtistId
            """)
    List<ArtistSeed> findUnregistered(Pageable pageable);

    // iTunes 출처 별칭이 하나도 없는 아티스트. 공연 매칭 전에 이름 별칭을 채울 대상
    @Query("""
            select artist from Artist artist
            where not exists (
                select 1 from ArtistAlias alias
                where alias.artist = artist and alias.source = ITUNES)
            order by artist.id
            """)
    List<Artist> findWithoutItunesAlias();

    // 처음 보는 아티스트가 먼저, 그다음 FOUND는 foundBefore, NONE은 noneBefore 이전에 확인한 순서대로
    // MBID를 한 번도 확인하지 않은 아티스트도 포함. 수동 지정 MBID는 다시 볼 필요 없음
    @Query("""
            select artist from Artist artist
            where artist.imageStatus = PENDING
               or (artist.imageStatus = FOUND and artist.imageCheckedAt < :foundBefore)
               or (artist.imageStatus = NONE and artist.imageCheckedAt < :noneBefore)
               or (artist.mbidCheckedAt is null and (artist.mbidSource is null or artist.mbidSource <> MANUAL))
            order by artist.imageCheckedAt asc nulls first, artist.id asc
            """)
    List<Artist> findDueForImageCheck(@Param("foundBefore") LocalDateTime foundBefore,
            @Param("noneBefore") LocalDateTime noneBefore, Pageable pageable);
}
