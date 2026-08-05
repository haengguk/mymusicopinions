package com.example.mymusicopinion.services;

import com.example.mymusicopinion.dto.PostCommentRequestDto;
import com.example.mymusicopinion.exceptions.BadRequestException;
import com.example.mymusicopinion.exceptions.ForbiddenException;
import com.example.mymusicopinion.exceptions.ResourceNotFoundException;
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

import java.util.List;

@Service
@org.springframework.transaction.annotation.Transactional(readOnly = true)
public class PostCommentService {

    private final PostRepository postRepository;
    private final PostCommentRepository postCommentRepository;
    private final PostCommentLikeRepository postCommentLikeRepository;

    // 생성자를 통한 의존성 주입방식
    public PostCommentService(PostRepository postRepository, PostCommentRepository postCommentRepository,
            PostCommentLikeRepository postCommentLikeRepository) {
        this.postRepository = postRepository;
        this.postCommentRepository = postCommentRepository;
        this.postCommentLikeRepository = postCommentLikeRepository;
    }

    @org.springframework.transaction.annotation.Transactional
    public PostComment addComment(Long postId, PostCommentRequestDto postCommentRequestDto,
            User user) {
        Post post = postRepository.findById(postId)
                .orElseThrow(() -> new ResourceNotFoundException("해당 게시글이 없습니다."));

        PostComment comment = new PostComment();
        comment.setPost(post);
        comment.setComment(postCommentRequestDto.getComment());
        comment.setUser(user);

        post.setCommentCount(post.getCommentCount() + 1);

        return postCommentRepository.save(comment);
    }

    @org.springframework.transaction.annotation.Transactional
    public void toggleCommentLike(Long commentId, User user) {
        PostComment comment = postCommentRepository.findById(commentId)
                .orElseThrow(() -> new ResourceNotFoundException("해당 댓글이 없습니다."));

        java.util.Optional<PostCommentLike> existingLike = postCommentLikeRepository
                .findByUserAndPostComment(user, comment);

        if (existingLike.isPresent()) {
            postCommentLikeRepository.delete(existingLike.get());
            comment.setLikeCount(Math.max(0, comment.getLikeCount() - 1));
        } else {
            postCommentLikeRepository.save(new PostCommentLike(user, comment));
            comment.setLikeCount(comment.getLikeCount() + 1);
        }
    }

    public List<PostComment> getCommentsByPostId(Long postId) {
        return postCommentRepository.findByPostId(postId);
    }

    public Page<com.example.mymusicopinion.dto.PostCommentResponseDto> getCommentsByPostId(Long postId,
            Pageable pageable) {
        postRepository.findById(postId)
                .orElseThrow(() -> new ResourceNotFoundException("해당 게시물이 없습니다."));
        return postCommentRepository.findByPostId(postId, pageable)
                .map(com.example.mymusicopinion.dto.PostCommentResponseDto::from);
    }

    @org.springframework.transaction.annotation.Transactional
    public PostComment updateComment(Long postId, Long commentId, PostCommentRequestDto postCommentRequestDto,
            User user) {
        PostComment comment = postCommentRepository.findById(commentId)
                .orElseThrow(() -> new ResourceNotFoundException("해당 댓글이 없습니다."));

        validateComment(postId, comment, user);

        comment.setComment(postCommentRequestDto.getComment());

        return postCommentRepository.save(comment);
    }

    @org.springframework.transaction.annotation.Transactional
    public void deleteComment(Long postId, Long commentId, User user) {
        if (!postRepository.existsById(postId)) {
            throw new ResourceNotFoundException("해당 게시글이 없습니다.");
        }

        PostComment comment = postCommentRepository.findById(commentId)
                .orElseThrow(() -> new ResourceNotFoundException("해당 댓글이 없습니다."));
        validateComment(postId, comment, user);

        Post post = comment.getPost();
        post.setCommentCount(Math.max(0, post.getCommentCount() - 1));

        postCommentRepository.deleteById(commentId);
    }

    private void validateComment(Long postId, PostComment comment, User user) {
        if (!comment.getPost().getId().equals(postId)) {
            throw new BadRequestException("해당 게시글의 댓글이 아닙니다.");
        }
        if (comment.getUser() == null || user == null || !comment.getUser().getId().equals(user.getId())) {
            throw new ForbiddenException("댓글 작성자만 수정하거나 삭제할 수 있습니다.");
        }
    }
}
