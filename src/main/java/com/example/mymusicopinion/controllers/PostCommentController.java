package com.example.mymusicopinion.controllers;

import com.example.mymusicopinion.dto.PostCommentRequestDto;
import com.example.mymusicopinion.models.PostComment;
import com.example.mymusicopinion.services.PostCommentService;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import com.example.mymusicopinion.dto.PostCommentResponseDto;
import com.example.mymusicopinion.security.UserDetailsImpl;

@RestController
@RequestMapping("/api/board/{postId}/comments")
public class PostCommentController {

    private final PostCommentService postCommentService;

    public PostCommentController(PostCommentService postCommentService) {
        this.postCommentService = postCommentService;
    }

    @PostMapping
    public ResponseEntity<PostCommentResponseDto> addComment(
            @PathVariable("postId") Long postId,
            @Valid @RequestBody PostCommentRequestDto postCommentRequestDto,
            @AuthenticationPrincipal UserDetailsImpl userDetails) {
        PostComment postComment = postCommentService.addComment(postId, postCommentRequestDto, userDetails.getUser());

        return ResponseEntity.status(HttpStatus.CREATED).body(PostCommentResponseDto.from(postComment));
    }

    @PostMapping("/{commentId}/like")
    public ResponseEntity<Void> likeComment(
            @PathVariable("postId") Long postId,
            @PathVariable("commentId") Long commentId,
            @AuthenticationPrincipal UserDetailsImpl userDetails) {
        postCommentService.toggleCommentLike(commentId, userDetails.getUser());
        return ResponseEntity.ok().build();
    }

    @GetMapping
    public ResponseEntity<Page<PostCommentResponseDto>> getPagedPostComments(
            @PathVariable("postId") Long postId,
            @PageableDefault(size = 10, sort = "createdAt", direction = Sort.Direction.ASC) Pageable pageable) {
        Page<PostCommentResponseDto> page = postCommentService.getCommentsByPostId(postId, pageable);
        return ResponseEntity.ok(page);
    }

    @PutMapping("/{commentId}")
    public ResponseEntity<PostCommentResponseDto> updateComment(
            @PathVariable("postId") Long postId,
            @PathVariable("commentId") Long commentId,
            @Valid @RequestBody PostCommentRequestDto postCommentRequestDto,
            @AuthenticationPrincipal UserDetailsImpl userDetails) {

        PostComment updatedComment = postCommentService
                .updateComment(postId, commentId, postCommentRequestDto, userDetails.getUser());

        return ResponseEntity.ok(PostCommentResponseDto.from(updatedComment));
    }

    @DeleteMapping("/{commentId}")
    public ResponseEntity<Void> deleteComment(
            @PathVariable("postId") Long postId,
            @PathVariable("commentId") Long commentId,
            @AuthenticationPrincipal UserDetailsImpl userDetails) {

        postCommentService.deleteComment(postId, commentId, userDetails.getUser());
        return ResponseEntity.noContent().build();
    }

}
