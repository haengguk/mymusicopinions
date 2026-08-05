package com.example.mymusicopinion.controllers;

import com.example.mymusicopinion.dto.ReviewRequestDto;
import com.example.mymusicopinion.dto.ReviewResponseDto;
import com.example.mymusicopinion.dto.ReviewUpdateRequestDto;
import com.example.mymusicopinion.models.Review;
import com.example.mymusicopinion.services.ReviewService;
import com.example.mymusicopinion.security.UserDetailsImpl;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/reviews")
public class ReviewController {

    private final ReviewService reviewService;

    public ReviewController(ReviewService reviewService) {
        this.reviewService = reviewService;
    }

    @PostMapping
    public ResponseEntity<Review> addReview(
            @Valid @RequestBody ReviewRequestDto reviewRequestDto,
            @AuthenticationPrincipal UserDetailsImpl userDetails) {

        Review savedReview = reviewService.addReview(reviewRequestDto, userDetails.getUser());

        return ResponseEntity.status(HttpStatus.CREATED).body(savedReview);
    }

    @PutMapping("/{id}")
    public ResponseEntity<ReviewResponseDto> updateReview(
            @PathVariable("id") Long id,
            @Valid @RequestBody ReviewUpdateRequestDto reviewRequestDto,
            @AuthenticationPrincipal UserDetailsImpl userDetails) {
        Review updateReview = reviewService.updateReview(id, reviewRequestDto, userDetails.getUser());
        return ResponseEntity.ok(ReviewResponseDto.from(updateReview));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteReview(
            @PathVariable("id") Long id,
            @AuthenticationPrincipal UserDetailsImpl userDetails) {
        reviewService.deleteReview(id, userDetails.getUser());
        return ResponseEntity.noContent().build();
    }

    @GetMapping
    public ResponseEntity<Object> getReviews(
            @RequestParam(value = "songId", required = false) Long songId,
            @RequestParam(value = "sort", required = false, defaultValue = "latest") String sort,
            @PageableDefault(size = 10) Pageable pageable) {

        if (songId != null) {
            return ResponseEntity.ok(reviewService.getReviewBySong(songId, sort));
        }

        Page<ReviewResponseDto> dtoPage = reviewService
                .getAllReviews(pageable);

        return ResponseEntity.ok(dtoPage);
    }

    @PostMapping("/{id}/like")
    public ResponseEntity<Void> likeReview(
            @PathVariable("id") Long id,
            @AuthenticationPrincipal UserDetailsImpl userDetails) {
        reviewService.toggleReviewLike(id, userDetails.getUser());
        return ResponseEntity.ok().build();
    }
}
