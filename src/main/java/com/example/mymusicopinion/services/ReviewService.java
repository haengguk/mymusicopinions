package com.example.mymusicopinion.services;

import com.example.mymusicopinion.dto.ReviewRequestDto;
import com.example.mymusicopinion.dto.ReviewResponseDto;
import com.example.mymusicopinion.dto.ReviewUpdateRequestDto;
import com.example.mymusicopinion.exceptions.ForbiddenException;
import com.example.mymusicopinion.exceptions.ResourceNotFoundException;
import com.example.mymusicopinion.models.Review;
import com.example.mymusicopinion.models.ReviewLike;
import com.example.mymusicopinion.models.Song;
import com.example.mymusicopinion.models.User;
import com.example.mymusicopinion.repositories.ReviewLikeRepository;
import com.example.mymusicopinion.repositories.ReviewRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@Transactional(readOnly = true)
public class ReviewService {

    private final ReviewRepository reviewRepository;
    private final SongService songService;
    private final ReviewLikeRepository reviewLikeRepository;

    // 생성자를 통한 의존성 주입방식
    public ReviewService(ReviewRepository reviewRepository, SongService songService,
            ReviewLikeRepository reviewLikeRepository) {
        this.reviewRepository = reviewRepository;
        this.songService = songService;
        this.reviewLikeRepository = reviewLikeRepository;
    }

    @Transactional
    public Review addReview(ReviewRequestDto reviewRequestDto, User user) {
        Song song = songService.getOrCreateSong(reviewRequestDto);

        if (reviewRepository.existsBySongIdAndUserId(song.getId(), user.getId())) {
            throw new IllegalArgumentException("이미 이 노래에 대한 리뷰를 작성하셨습니다.");
        }

        Review review = new Review();
        review.setSong(song);
        review.setRating((byte) reviewRequestDto.getRating());
        review.setComment(reviewRequestDto.getComment());
        review.setUser(user);

        Review savedReview = reviewRepository.save(review);
        songService.updateSongStats(song.getId());
        return savedReview;
    }

    public List<ReviewResponseDto> getReviewBySong(Long songId, String sort) {
        org.springframework.data.domain.Sort sortObj = org.springframework.data.domain.Sort
                .by(org.springframework.data.domain.Sort.Direction.DESC, "createdAt");

        if ("likes".equals(sort)) {
            sortObj = org.springframework.data.domain.Sort.by(org.springframework.data.domain.Sort.Direction.DESC,
                    "likeCount");
        }

        return reviewRepository.findBySongId(songId, sortObj)
                .stream()
                .map(ReviewResponseDto::from)
                .toList();
    }

    public Review updateReview(Long id, ReviewUpdateRequestDto reviewRequestDto, User user) {
        Review updateReview = reviewRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("해당 리뷰가 없습니다"));

        validateOwner(updateReview, user);

        updateReview.setComment(reviewRequestDto.getComment());
        updateReview.setRating((byte) reviewRequestDto.getRating());

        Review savedReview = reviewRepository.save(updateReview);
        songService.updateSongStats(updateReview.getSong().getId());
        return savedReview;
    }

    public void deleteReview(Long id, User user) {
        Review review = reviewRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("해당 리뷰가 없습니다."));
        validateOwner(review, user);
        Long songId = review.getSong().getId();

        reviewRepository.delete(review);
        songService.updateSongStats(songId);
    }

    public Page<ReviewResponseDto> getReviewBySongId(Long songId, Pageable pageable) {
        return reviewRepository.findBySongId(songId, pageable).map(ReviewResponseDto::from);
    }

    @Transactional
    public void toggleReviewLike(Long reviewId, User user) {
        Review review = reviewRepository.findByIdForUpdate(reviewId)
                .orElseThrow(() -> new ResourceNotFoundException("해당 리뷰가 없습니다"));

        java.util.Optional<ReviewLike> existingLike = reviewLikeRepository
                .findByReviewAndUser(review, user);

        if (existingLike.isPresent()) {
            reviewLikeRepository.delete(existingLike.get());
            review.setLikeCount(Math.max(0, review.getLikeCount() - 1));
        } else {
            reviewLikeRepository.save(new ReviewLike(user, review));
            review.setLikeCount(review.getLikeCount() + 1);
        }
    }

    public Page<ReviewResponseDto> getAllReviews(Pageable pageable) {
        return reviewRepository.findAll(pageable).map(ReviewResponseDto::from);
    }

    private void validateOwner(Review review, User user) {
        if (review.getUser() == null || user == null || !review.getUser().getId().equals(user.getId())) {
            throw new ForbiddenException("리뷰 작성자만 수정하거나 삭제할 수 있습니다.");
        }
    }
}
