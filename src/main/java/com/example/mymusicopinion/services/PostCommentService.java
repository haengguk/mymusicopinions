package com.example.mymusicopinion.services;

import com.example.mymusicopinion.dto.PostCommentRequestDto;
import com.example.mymusicopinion.dto.PostCommentResponseDto;
import com.example.mymusicopinion.exceptions.BusinessException;
import com.example.mymusicopinion.exceptions.ErrorCode;
import com.example.mymusicopinion.models.Post;
import com.example.mymusicopinion.models.PostComment;
import com.example.mymusicopinion.models.PostCommentLike;
import com.example.mymusicopinion.models.User;
import com.example.mymusicopinion.repositories.PostCommentLikeRepository;
import com.example.mymusicopinion.repositories.PostCommentRepository;
import com.example.mymusicopinion.repositories.PostRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;

@Service
@Transactional(readOnly = true)
public class PostCommentService {

    private final PostRepository postRepository;
    private final PostCommentRepository postCommentRepository;
    private final PostCommentLikeRepository postCommentLikeRepository;

    public PostCommentService(PostRepository postRepository, PostCommentRepository postCommentRepository,
            PostCommentLikeRepository postCommentLikeRepository) {
        this.postRepository = postRepository;
        this.postCommentRepository = postCommentRepository;
        this.postCommentLikeRepository = postCommentLikeRepository;
    }

    @Transactional
    public PostCommentResponseDto addComment(Long postId, PostCommentRequestDto postCommentRequestDto,
            User user) {
        Post post = postRepository.findByIdForUpdate(postId)
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND, "해당 게시글이 없습니다."));

        PostComment comment = new PostComment();
        comment.setPost(post);
        comment.setComment(postCommentRequestDto.getComment());
        comment.setUser(user);

        post.setCommentCount(post.getCommentCount() + 1);

        return PostCommentResponseDto.from(postCommentRepository.save(comment));
    }

    @Transactional
    public void toggleCommentLike(Long commentId, User user) {
        PostComment comment = postCommentRepository.findByIdForUpdate(commentId)
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND, "해당 댓글이 없습니다."));

        Optional<PostCommentLike> existingLike = postCommentLikeRepository
                .findByUserAndPostComment(user, comment);

        if (existingLike.isPresent()) {
            postCommentLikeRepository.delete(existingLike.get());
            comment.setLikeCount(Math.max(0, comment.getLikeCount() - 1));
        } else {
            postCommentLikeRepository.save(new PostCommentLike(user, comment));
            comment.setLikeCount(comment.getLikeCount() + 1);
        }
    }

    public Page<PostCommentResponseDto> getCommentsByPostId(Long postId,
            Pageable pageable) {
        validatePostExists(postId);
        return postCommentRepository.findByPostIdAndDeletedAtIsNull(postId, pageable)
                .map(PostCommentResponseDto::from);
    }

    @Transactional
    public PostCommentResponseDto updateComment(Long postId, Long commentId, PostCommentRequestDto postCommentRequestDto,
            User user) {
        validatePostExists(postId);
        PostComment comment = postCommentRepository.findByIdAndDeletedAtIsNull(commentId)
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND, "해당 댓글이 없습니다."));

        validateComment(postId, comment, user);

        comment.setComment(postCommentRequestDto.getComment());

        return PostCommentResponseDto.from(comment);
    }

    @Transactional
    public void deleteComment(Long postId, Long commentId, User user) {
        // 게시글을 먼저 잠가 같은 댓글의 동시 삭제가 카운터를 두 번 차감하지 않게 한다.
        Post post = postRepository.findByIdForUpdate(postId)
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND, "해당 게시글이 없습니다."));

        PostComment comment = postCommentRepository.findByIdAndDeletedAtIsNull(commentId)
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND, "해당 댓글이 없습니다."));
        validateComment(postId, comment, user);

        post.setCommentCount(Math.max(0, post.getCommentCount() - 1));

        comment.markDeleted();
    }

    private void validatePostExists(Long postId) {
        if (!postRepository.existsByIdAndDeletedAtIsNull(postId)) {
            throw new BusinessException(ErrorCode.NOT_FOUND, "해당 게시글이 없습니다.");
        }
    }

    private void validateComment(Long postId, PostComment comment, User user) {
        if (!comment.getPost().getId().equals(postId)) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "해당 게시글의 댓글이 아닙니다.");
        }
        if (comment.getUser() == null || user == null || !comment.getUser().getId().equals(user.getId())) {
            throw new BusinessException(ErrorCode.FORBIDDEN, "댓글 작성자만 수정하거나 삭제할 수 있습니다.");
        }
    }
}
