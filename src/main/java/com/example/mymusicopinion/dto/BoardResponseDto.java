package com.example.mymusicopinion.dto;

import com.example.mymusicopinion.models.Post;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
public class BoardResponseDto {
    private Long id;
    private String title;
    private int commentCount;
    private int likeCount;
    private LocalDateTime createdAt;
    private String category;

    // 추천 게시글에만 포함되는 곡 정보
    private String songTitle;
    private String songImageUrl;

    public static BoardResponseDto from(Post post) {
        BoardResponseDto dto = new BoardResponseDto();
        dto.setId(post.getId());
        dto.setTitle(post.getTitle());
        dto.setCategory(post.getCategory());
        dto.setLikeCount(post.getLikeCount());
        dto.setCreatedAt(post.getCreatedAt());

        if (post.getSong() != null) {
            dto.setSongTitle(post.getSong().getTitle());
            dto.setSongImageUrl(post.getSong().getImageUrl());
        }

        // 댓글 수는 조회 방식에 따라 별도로 채운다.
        return dto;
    }
}
