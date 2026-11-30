package com.example.mymusicopinion.repositories;

import com.example.mymusicopinion.models.Activity;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface ActivityRepository extends JpaRepository<Activity, Long> {

    // 삭제된 리뷰·글, 추천글이 아닌 글, 탈퇴한 작성자는 limit 전에 거름. 자바에서 빼면 페이지가 비는 문제 방지.
    String VISIBLE = """
            a.actor.deletedAt is null
            and a.id < :cursor
            and (
                (a.type = REVIEW and exists (
                    select 1 from Review r where r.id = a.review.id and r.deletedAt is null))
                or (a.type = POST and exists (
                    select 1 from Post p where p.id = a.post.id and p.deletedAt is null and p.category = RECOMMEND))
            )
            order by a.id desc
            """;

    @Query("""
            select a from Activity a join fetch a.actor
            where a.actor.id in (select f.followee.id from Follow f where f.follower.id = :viewerId)
            and\s""" + VISIBLE)
    List<Activity> findFeed(@Param("viewerId") Long viewerId, @Param("cursor") Long cursor, Pageable pageable);

    @Query("""
            select a from Activity a join fetch a.actor
            where a.actor.id = :userId
            and\s""" + VISIBLE)
    List<Activity> findByActor(@Param("userId") Long userId, @Param("cursor") Long cursor, Pageable pageable);
}
