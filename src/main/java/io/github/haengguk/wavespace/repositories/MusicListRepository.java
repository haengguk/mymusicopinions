package io.github.haengguk.wavespace.repositories;

import io.github.haengguk.wavespace.models.MusicList;
import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

// 삭제된 리스트는 조회 메서드마다 deletedAt 조건으로 제외. 빈 리스트는 공개 목록 쿼리에서 itemCount 조건으로 제외
public interface MusicListRepository extends JpaRepository<MusicList, Long> {

    // 신고 관리 미리보기. 삭제된 리스트도 포함하고 작성자를 함께 읽어 N+1 방지
    @Query("select l from MusicList l join fetch l.user where l.id in :ids")
    List<MusicList> findForReportPreview(@Param("ids") Collection<Long> ids);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select l from MusicList l where l.id = :id and l.deletedAt is null")
    Optional<MusicList> findByIdForUpdate(@Param("id") Long id);

    Optional<MusicList> findByIdAndDeletedAtIsNull(Long id);

    // 외부 조회 전 권한 확인용. 트랜잭션 밖에서 프록시를 건드리지 않도록 작성자 번호만 조회
    @Query("select l.user.id from MusicList l where l.id = :id and l.deletedAt is null")
    Optional<Long> findOwnerIdById(@Param("id") Long id);

    @Query("select l from MusicList l join fetch l.user where l.id = :id and l.deletedAt is null")
    Optional<MusicList> findDetailById(@Param("id") Long id);

    @Query(value = "select l from MusicList l join fetch l.user where l.deletedAt is null and l.itemCount > 0",
            countQuery = "select count(l) from MusicList l where l.deletedAt is null and l.itemCount > 0")
    Page<MusicList> findPublic(Pageable pageable);

    // 본인이 보면 빈 리스트도 포함. 비로그인은 어떤 사용자와도 일치하지 않는 번호를 넘김
    @Query(value = """
            select l from MusicList l join fetch l.user
            where l.user.id = :userId and l.deletedAt is null and (l.itemCount > 0 or l.user.id = :viewerId)
            """,
            countQuery = """
                    select count(l) from MusicList l
                    where l.user.id = :userId and l.deletedAt is null and (l.itemCount > 0 or l.user.id = :viewerId)
                    """)
    Page<MusicList> findByOwner(@Param("userId") Long userId, @Param("viewerId") Long viewerId, Pageable pageable);

    // 링크 미리보기용. 빈 리스트는 세지 않음
    @Query("select count(l) from MusicList l where l.user.id = :userId and l.deletedAt is null and l.itemCount > 0")
    long countPublicByOwner(@Param("userId") Long userId);

    @Query("select l from MusicList l where l.user.id = :userId and l.deletedAt is null order by l.updatedAt desc, l.id desc")
    List<MusicList> findAllByOwner(@Param("userId") Long userId);

    @Query("""
            select l from MusicList l join fetch l.user
            where l.deletedAt is null and l.itemCount > 0
            and exists (select 1 from MusicListItem i where i.list = l and i.song.id = :songId)
            order by l.likeCount desc, l.id desc
            """)
    List<MusicList> findPublicBySong(@Param("songId") Long songId, Pageable pageable);

    @Query("""
            select l from MusicList l join fetch l.user
            where l.deletedAt is null and l.itemCount > 0
            and exists (select 1 from MusicListItem i where i.list = l and i.album.itunesCollectionId = :collectionId)
            order by l.likeCount desc, l.id desc
            """)
    List<MusicList> findPublicByAlbum(@Param("collectionId") Long collectionId, Pageable pageable);

    // 알림 요약용 일괄 조회. 빈 리스트도 포함하고 삭제된 리스트만 제외
    List<MusicList> findByIdInAndDeletedAtIsNull(Collection<Long> ids);

    // 피드에 쓰는 일괄 조회. 삭제됐거나 빈 리스트는 제외
    @Query("select l from MusicList l where l.id in :ids and l.deletedAt is null and l.itemCount > 0")
    List<MusicList> findVisibleByIdIn(@Param("ids") Collection<Long> ids);
}
