package com.example.mymusicopinion.services;

import com.example.mymusicopinion.dto.ReviewRequestDto;
import com.example.mymusicopinion.dto.ReviewResponseDto;
import com.example.mymusicopinion.dto.ReviewUpdateRequestDto;
import com.example.mymusicopinion.exceptions.BusinessException;
import com.example.mymusicopinion.exceptions.ErrorCode;
import com.example.mymusicopinion.models.Review;
import com.example.mymusicopinion.models.ReviewLike;
import com.example.mymusicopinion.models.Song;
import com.example.mymusicopinion.models.User;
import com.example.mymusicopinion.repositories.ReviewLikeRepository;
import com.example.mymusicopinion.repositories.ReviewRepository;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;

import java.util.List;
import java.util.Optional;

@Service
@Transactional(readOnly = true)
public class ReviewService {

    private static final String DUPLICATE_REVIEW_MESSAGE = "이미 이 노래에 대한 리뷰를 작성하셨습니다.";

    private final ReviewRepository reviewRepository;
    private final SongService songService;
    private final ReviewLikeRepository reviewLikeRepository;
    private final TransactionTemplate transactionTemplate;

    public ReviewService(ReviewRepository reviewRepository, SongService songService,
            ReviewLikeRepository reviewLikeRepository, TransactionTemplate transactionTemplate) {
        this.reviewRepository = reviewRepository;
        this.songService = songService;
        this.reviewLikeRepository = reviewLikeRepository;
        this.transactionTemplate = transactionTemplate;
    }

    // 곡 조회·생성(외부 호출 포함)은 트랜잭션 밖에서 끝내고, 리뷰 저장만 하나의 트랜잭션으로 묶는다.
    @Transactional(propagation = Propagation.NOT_SUPPORTED)
    public ReviewResponseDto addReview(ReviewRequestDto reviewRequestDto, User user) {
        Long songId = songService.findOrCreate(reviewRequestDto.getItunesTrackId()).getId();
        return transactionTemplate.execute(status -> saveReview(songId, reviewRequestDto, user));
    }

    private ReviewResponseDto saveReview(Long songId, ReviewRequestDto reviewRequestDto, User user) {
        Song song = songService.lockSong(songId);

        if (reviewRepository.existsBySongIdAndUserIdAndDeletedAtIsNull(song.getId(), user.getId())) {
            throw new BusinessException(ErrorCode.CONFLICT, DUPLICATE_REVIEW_MESSAGE);
        }

        Review review = new Review();
        review.setSong(song);
        review.setRating((byte) reviewRequestDto.getRating());
        review.setComment(reviewRequestDto.getComment());
        review.setUser(user);

        Review savedReview;
        try {
            savedReview = reviewRepository.saveAndFlush(review);
        } catch (DataIntegrityViolationException e) {
            // 동시에 들어온 중복 작성은 위 확인을 통과하므로 유니크 제약 위반으로 판별한다.
            throw new BusinessException(ErrorCode.CONFLICT, DUPLICATE_REVIEW_MESSAGE);
        }
        songService.updateSongStats(song.getId());
        return ReviewResponseDto.from(savedReview);
    }

    public List<ReviewResponseDto> getReviewBySong(Long songId, String sort) {
        Sort sortObj = Sort.by(Sort.Direction.DESC, "createdAt");

        if ("likes".equals(sort)) {
            sortObj = Sort.by(Sort.Direction.DESC, "likeCount");
        }

        return reviewRepository.findBySongIdAndDeletedAtIsNull(songId, sortObj)
                .stream()
                .map(ReviewResponseDto::from)
                .toList();
    }

    @Transactional
    public ReviewResponseDto updateReview(Long id, ReviewUpdateRequestDto reviewRequestDto, User user) {
        Review updateReview = findActiveReviewLockingSong(id, "해당 리뷰가 없습니다");

        validateOwner(updateReview, user);

        updateReview.setComment(reviewRequestDto.getComment());
        updateReview.setRating((byte) reviewRequestDto.getRating());

        songService.updateSongStats(updateReview.getSong().getId());
        return ReviewResponseDto.from(updateReview);
    }

    @Transactional
    public void deleteReview(Long id, User user) {
        Review review = findActiveReviewLockingSong(id, "해당 리뷰가 없습니다.");
        validateOwner(review, user);

        review.markDeleted();
        songService.updateSongStats(review.getSong().getId());
    }

    public Page<ReviewResponseDto> getReviewBySongId(Long songId, Pageable pageable) {
        return reviewRepository.findBySongIdAndDeletedAtIsNull(songId, pageable).map(ReviewResponseDto::from);
    }

    @Transactional
    public void toggleReviewLike(Long reviewId, User user) {
        Review review = reviewRepository.findByIdForUpdate(reviewId)
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND, "해당 리뷰가 없습니다"));

        Optional<ReviewLike> existingLike = reviewLikeRepository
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
        return reviewRepository.findByDeletedAtIsNull(pageable).map(ReviewResponseDto::from);
    }

    // 곡을 먼저 잠근 뒤 리뷰를 다시 읽어, 락을 기다리는 사이 삭제된 리뷰를 걸러낸다.
    private Review findActiveReviewLockingSong(Long reviewId, String notFoundMessage) {
        Review found = reviewRepository.findByIdAndDeletedAtIsNull(reviewId)
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND, notFoundMessage));
        songService.lockSong(found.getSong().getId());
        return reviewRepository.findByIdForUpdate(reviewId)
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND, notFoundMessage));
    }

    private void validateOwner(Review review, User user) {
        if (review.getUser() == null || user == null || !review.getUser().getId().equals(user.getId())) {
            throw new BusinessException(ErrorCode.FORBIDDEN, "리뷰 작성자만 수정하거나 삭제할 수 있습니다.");
        }
    }
}
