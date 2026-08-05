package com.example.mymusicopinion.controllers;

import com.example.mymusicopinion.dto.PostRequestDto;
import com.example.mymusicopinion.dto.PostResponseDto;
import com.example.mymusicopinion.models.Post;
import com.example.mymusicopinion.models.User;
import com.example.mymusicopinion.security.UserDetailsImpl;
import com.example.mymusicopinion.services.PostService;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.data.domain.Pageable;

@RestController
@RequestMapping("/api/board")
public class PostController {

    private final PostService postService;

    public PostController(PostService postService) {
        this.postService = postService;
    }

    @PostMapping
    public ResponseEntity addPost(@Valid @RequestBody PostRequestDto postRequestDto,
            @AuthenticationPrincipal UserDetailsImpl userDetails) {
        User user = userDetails.getUser();

        Post newPost = postService.addPost(postRequestDto, user);

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(PostResponseDto.from(newPost));
    }

    @GetMapping
    public Page<PostResponseDto> getPagedPosts(
            @RequestParam(required = false) String category,
            @PageableDefault(size = 10, sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable) {

        if (category != null && !category.isEmpty()) {
            return postService.getPostsByCategory(category, pageable);
        }
        return postService.getAllPosts(pageable);
    }

    @GetMapping("/{id}")
    public ResponseEntity<PostResponseDto> getPostById(@PathVariable("id") Long id) {
        return ResponseEntity.ok(postService.getPostResponseDtoById(id));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deletePostById(
            @PathVariable("id") Long id,
            @AuthenticationPrincipal UserDetailsImpl userDetails) {
        postService.deletePostById(id, userDetails.getUser());
        return ResponseEntity.noContent().build();
    }

    @PutMapping("/{id}")
    public ResponseEntity<PostResponseDto> updatePostById(
            @PathVariable("id") Long id,
            @Valid @RequestBody PostRequestDto postRequestDto,
            @AuthenticationPrincipal UserDetailsImpl userDetails) {
        Post updatedPost = postService.updatePostById(id, postRequestDto, userDetails.getUser());
        return ResponseEntity.ok(PostResponseDto.from(updatedPost));
    }

    @PostMapping("/{id}/like")
    public ResponseEntity<Void> likePost(
            @PathVariable("id") Long id,
            @AuthenticationPrincipal UserDetailsImpl userDetails) {
        postService.togglePostLike(id, userDetails.getUser());
        return ResponseEntity.ok().build();
    }

}
