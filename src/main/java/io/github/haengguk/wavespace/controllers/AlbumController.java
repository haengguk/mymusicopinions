package io.github.haengguk.wavespace.controllers;

import io.github.haengguk.wavespace.dto.AlbumRatingSummaryResponseDto;
import io.github.haengguk.wavespace.dto.AlbumResponseDto;
import io.github.haengguk.wavespace.dto.AlbumReviewRequestDto;
import io.github.haengguk.wavespace.dto.AlbumStatusResponseDto;
import io.github.haengguk.wavespace.dto.PopularAlbumResponseDto;
import io.github.haengguk.wavespace.dto.ReviewResponseDto;
import io.github.haengguk.wavespace.security.AuthUser;
import io.github.haengguk.wavespace.services.AlbumService;
import io.github.haengguk.wavespace.services.ReviewService;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/albums")
public class AlbumController {

    private final AlbumService albumService;
    private final ReviewService reviewService;

    public AlbumController(AlbumService albumService, ReviewService reviewService) {
        this.albumService = albumService;
        this.reviewService = reviewService;
    }

    @GetMapping("/popular")
    public List<PopularAlbumResponseDto> getPopularAlbums(
            @RequestParam(value = "country", defaultValue = "KR") String country,
            @RequestParam(value = "limit", defaultValue = "12") int limit) {
        return albumService.getPopular(country, limit);
    }

    @GetMapping("/{itunesCollectionId}")
    public AlbumResponseDto getAlbum(@PathVariable("itunesCollectionId") Long itunesCollectionId) {
        return albumService.getAlbum(itunesCollectionId);
    }

    @GetMapping("/{itunesCollectionId}/ratings")
    public AlbumRatingSummaryResponseDto getRatingSummary(@PathVariable("itunesCollectionId") Long itunesCollectionId) {
        return albumService.getRatingSummary(itunesCollectionId);
    }

    @GetMapping("/{itunesCollectionId}/reviews")
    public Page<ReviewResponseDto> getReviews(
            @PathVariable("itunesCollectionId") Long itunesCollectionId,
            @RequestParam(value = "sort", defaultValue = "createdAt") String sort,
            @RequestParam(value = "page", defaultValue = "0") int page,
            @RequestParam(value = "size", defaultValue = "10") int size,
            @AuthenticationPrincipal AuthUser authUser) {
        return reviewService.getReviewByAlbum(itunesCollectionId, sort, page, size,
                authUser == null ? null : authUser.id());
    }

    @GetMapping("/{itunesCollectionId}/status")
    public AlbumStatusResponseDto getStatus(
            @PathVariable("itunesCollectionId") Long itunesCollectionId,
            @AuthenticationPrincipal AuthUser authUser) {
        return albumService.getStatus(itunesCollectionId, authUser.id());
    }

    @PostMapping("/{itunesCollectionId}/reviews")
    public ResponseEntity<ReviewResponseDto> addReview(
            @PathVariable("itunesCollectionId") Long itunesCollectionId,
            @Valid @RequestBody AlbumReviewRequestDto request,
            @AuthenticationPrincipal AuthUser authUser) {
        ReviewResponseDto saved = reviewService.addAlbumReview(itunesCollectionId, request, authUser.id());
        return ResponseEntity.status(HttpStatus.CREATED).body(saved);
    }
}
