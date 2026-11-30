package com.example.mymusicopinion.controllers;

import com.example.mymusicopinion.dto.BoardResponseDto;
import com.example.mymusicopinion.dto.MyRatingStatsResponseDto;
import com.example.mymusicopinion.dto.PreferredGenresRequestDto;
import com.example.mymusicopinion.dto.PreferredGenresResponseDto;
import com.example.mymusicopinion.dto.PublicUserResponseDto;
import com.example.mymusicopinion.dto.ReviewResponseDto;
import com.example.mymusicopinion.dto.UserResponseDto;
import com.example.mymusicopinion.dto.UserUpdateRequestDto;
import com.example.mymusicopinion.dto.SongResponseDto;
import com.example.mymusicopinion.dto.WithdrawRequestDto;
import com.example.mymusicopinion.security.AuthUser;
import com.example.mymusicopinion.services.UserService;
import com.example.mymusicopinion.services.WithdrawalService;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/users")
public class UserController {

    private final UserService userService;
    private final WithdrawalService withdrawalService;

    public UserController(UserService userService, WithdrawalService withdrawalService) {
        this.userService = userService;
        this.withdrawalService = withdrawalService;
    }

    @GetMapping("/me")
    public ResponseEntity<UserResponseDto> getMyInfo(@AuthenticationPrincipal AuthUser authUser) {
        return ResponseEntity.ok(userService.getMyInfo(authUser.id()));
    }

    @PutMapping("/me")
    public ResponseEntity<UserResponseDto> updateMyInfo(
            @AuthenticationPrincipal AuthUser authUser,
            @RequestBody UserUpdateRequestDto requestDto) {
        return ResponseEntity.ok(userService.updateUserInfo(authUser.id(), requestDto));
    }

    @PutMapping("/me/genres")
    public ResponseEntity<PreferredGenresResponseDto> updatePreferredGenres(
            @AuthenticationPrincipal AuthUser authUser,
            @Valid @RequestBody PreferredGenresRequestDto requestDto) {
        return ResponseEntity.ok(userService.updatePreferredGenres(authUser.id(), requestDto.getGenres()));
    }

    @PostMapping("/me/onboarding/complete")
    public ResponseEntity<Void> completeOnboarding(@AuthenticationPrincipal AuthUser authUser) {
        userService.completeOnboarding(authUser.id());
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/me/withdrawal")
    public ResponseEntity<Void> withdraw(
            @AuthenticationPrincipal AuthUser authUser,
            @Valid @RequestBody WithdrawRequestDto requestDto) {
        withdrawalService.withdraw(authUser.id(), requestDto.getCurrentPassword());
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/{userId}")
    public ResponseEntity<PublicUserResponseDto> getPublicProfile(
            @PathVariable("userId") Long userId,
            @AuthenticationPrincipal AuthUser authUser) {
        return ResponseEntity.ok(userService.getPublicProfile(userId, authUser == null ? null : authUser.id()));
    }

    @GetMapping("/{userId}/reviews")
    public ResponseEntity<Page<ReviewResponseDto>> getPublicReviews(
            @PathVariable("userId") Long userId,
            @PageableDefault(size = 10, sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable,
            @AuthenticationPrincipal AuthUser authUser) {
        return ResponseEntity.ok(userService.getPublicReviews(userId, pageable, authUser == null ? null : authUser.id()));
    }

    @GetMapping("/{userId}/rating-stats")
    public ResponseEntity<MyRatingStatsResponseDto> getPublicRatingStats(@PathVariable("userId") Long userId) {
        return ResponseEntity.ok(userService.getPublicRatingStats(userId));
    }

    @GetMapping("/{userId}/posts")
    public ResponseEntity<Page<BoardResponseDto>> getPublicPosts(
            @PathVariable("userId") Long userId,
            @PageableDefault(size = 10, sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable) {
        return ResponseEntity.ok(userService.getPublicPosts(userId, pageable));
    }

    @GetMapping("/me/reviews")
    public ResponseEntity<List<ReviewResponseDto>> getMyReviews(
            @AuthenticationPrincipal AuthUser authUser) {
        return ResponseEntity.ok(userService.getMyReviews(authUser.id()));
    }

    @GetMapping("/me/rating-stats")
    public ResponseEntity<MyRatingStatsResponseDto> getMyRatingStats(
            @AuthenticationPrincipal AuthUser authUser) {
        return ResponseEntity.ok(userService.getMyRatingStats(authUser.id()));
    }

    @GetMapping("/me/favorites")
    public ResponseEntity<List<SongResponseDto>> getMyFavorites(
            @AuthenticationPrincipal AuthUser authUser) {
        return ResponseEntity.ok(userService.getMyFavorites(authUser.id()));
    }

    @GetMapping("/me/liked-songs")
    public ResponseEntity<List<SongResponseDto>> getMyLikedSongs(
            @AuthenticationPrincipal AuthUser authUser) {
        return ResponseEntity.ok(userService.getMyLikedSongs(authUser.id()));
    }

    @GetMapping("/me/posts")
    public ResponseEntity<List<BoardResponseDto>> getMyPosts(
            @AuthenticationPrincipal AuthUser authUser) {
        return ResponseEntity.ok(userService.getMyPosts(authUser.id()));
    }
}
