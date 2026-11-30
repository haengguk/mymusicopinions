package com.example.mymusicopinion.dto;

import com.example.mymusicopinion.models.ReviewComment;

import java.time.LocalDateTime;

// 리뷰 댓글에는 좋아요가 없음
public record ReviewCommentResponseDto(
        Long id,
        String content,
        LocalDateTime createdAt,
        Long userId,
        String username) {

    public static ReviewCommentResponseDto from(ReviewComment comment) {
        return new ReviewCommentResponseDto(comment.getId(), comment.getComment(), comment.getCreatedAt(),
                comment.getUser().getId(), comment.getUser().getDisplayName());
    }
}
