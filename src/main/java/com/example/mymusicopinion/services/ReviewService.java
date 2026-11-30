package com.example.mymusicopinion.services;

import com.example.mymusicopinion.dto.ReviewRequestDto;
import com.example.mymusicopinion.dto.ReviewResponseDto;
import com.example.mymusicopinion.dto.ReviewUpdateRequestDto;
import com.example.mymusicopinion.exceptions.BusinessException;
import com.example.mymusicopinion.exceptions.ErrorCode;
import com.example.mymusicopinion.models.Activity;
import com.example.mymusicopinion.models.Review;
import com.example.mymusicopinion.models.ReviewLike;
import com.example.mymusicopinion.models.Song;
import com.example.mymusicopinion.models.User;
import com.example.mymusicopinion.repositories.ActivityRepository;
import com.example.mymusicopinion.repositories.ReviewLikeRepository;
import com.example.mymusicopinion.repositories.ReviewRepository;
import com.example.mymusicopinion.repositories.UserRepository;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@Transactional(readOnly = true)
public class ReviewService {

    private static final String DUPLICATE_REVIEW_MESSAGE = "이미 이 노래에 대한 리뷰를 작성하셨습니다.";

    private final ReviewRepository reviewRepository;
    private final SongService songService;
    private final ReviewLikeRepository reviewLikeRepository;
    private final TransactionTemplate transactionTemplate;
    private final UserRepository userRepository;
    private final ActivityRepository activityRepository;

    public ReviewService(ReviewRepository reviewRepository, SongService songService,
            ReviewLikeRepository reviewLikeRepository, TransactionTemplate transactionTemplate,
            UserRepository userRepository, ActivityRepository activityRepository) {
        this.reviewRepository = reviewRepository;
        this.songService = songService;
        this.reviewLikeRepository = reviewLikeRepository;
        this.transactionTemplate = transactionTemplate;
        this.userRepository = userRepository;
        this.activityRepository = activityRepository;
    }

    // 곡 조회·생성(외부 호출 포함)은 트랜잭션 밖에서 끝내고, 리뷰 저장만 하나의 트랜잭션으로 묶는다.
    @Transactional(propagation = Propagation.NOT_SUPPORTED)
    public ReviewResponseDto addReview(ReviewRequestDto reviewRequestDto, Long userId) {
        Long songId = songService.findOrCreate(reviewRequestDto.getItunesTrackId()).getId();
        return transactionTemplate.execute(status -> saveReview(songId, reviewRequestDto, userId));
    }

    private ReviewResponseDto saveReview(Long songId, ReviewRequestDto reviewRequestDto, Long userId) {
        User user = userRepository.getReferenceById(userId);
        Song song = songService.lockSong(songId);

        if (reviewRepository.existsBySongIdAndUserIdAndDeletedAtIsNull(song.getId(), userId)) {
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
        // 활동 기록은 리뷰와 같은 트랜잭션. 저장이 실패하면 리뷰도 함께 롤백
        activityRepository.save(Activity.ofReview(savedReview));
        songService.updateSongStats(song.getId());
        return ReviewResponseDto.from(savedReview);
    }

    public List<ReviewResponseDto> getReviewBySong(Long songId, String sort, Long viewerId) {
        Sort sortObj = Sort.by(Sort.Direction.DESC, "createdAt");

        if ("likes".equals(sort)) {
            sortObj = Sort.by(Sort.Direction.DESC, "likeCount");
        }

        List<Review> reviews = reviewRepository.findBySongIdAndDeletedAtIsNull(songId, sortObj);
        Set<Long> likedIds = findLikedReviewIds(viewerId, reviews);
        return reviews.stream()
                .map(review -> ReviewResponseDto.from(review, likedIds.contains(review.getId())))
                .toList();
    }

    @Transactional
    public ReviewResponseDto updateReview(Long id, ReviewUpdateRequestDto reviewRequestDto, Long userId) {
        Review updateReview = findActiveReviewLockingSong(id, "해당 리뷰가 없습니다");

        validateWriter(updateReview, userId);

        updateReview.update((byte) reviewRequestDto.getRating(), reviewRequestDto.getComment());

        songService.updateSongStats(updateReview.getSong().getId());
        return ReviewResponseDto.from(updateReview, findLikedReviewIds(userId, List.of(updateReview)).contains(id));
    }

    @Transactional
    public void deleteReview(Long id, Long userId) {
        Review review = findActiveReviewLockingSong(id, "해당 리뷰가 없습니다.");
        validateWriter(review, userId);

        review.markDeleted();
        songService.updateSongStats(review.getSong().getId());
    }

    public Page<ReviewResponseDto> getReviewBySongId(Long songId, Pageable pageable, Long viewerId) {
        return withLiked(reviewRepository.findBySongIdAndDeletedAtIsNull(songId, pageable), viewerId);
    }

    @Transactional
    public void toggleReviewLike(Long reviewId, Long userId) {
        User user = userRepository.getReferenceById(userId);
        Review review = reviewRepository.findByIdForUpdate(reviewId)
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND, "해당 리뷰가 없습니다"));

        Optional<ReviewLike> existingLike = reviewLikeRepository
                .findByReviewAndUser(review, user);

        if (existingLike.isPresent()) {
            reviewLikeRepository.delete(existingLike.get());
            review.decreaseLikeCount();
        } else {
            reviewLikeRepository.save(new ReviewLike(user, review));
            review.increaseLikeCount();
        }
    }

    public Page<ReviewResponseDto> getAllReviews(Pageable pageable, Long viewerId) {
        return withLiked(reviewRepository.findCommentedReviews(pageable), viewerId);
    }

    private Page<ReviewResponseDto> withLiked(Page<Review> page, Long viewerId) {
        Set<Long> likedIds = findLikedReviewIds(viewerId, page.getContent());
        return page.map(review -> ReviewResponseDto.from(review, likedIds.contains(review.getId())));
    }

    // 비로그인이거나 목록이 비면 조회하지 않고, 그 외에는 목록 전체를 한 번의 쿼리로 확인한다.
    private Set<Long> findLikedReviewIds(Long viewerId, Collection<Review> reviews) {
        if (viewerId == null || reviews.isEmpty()) {
            return Set.of();
        }
        List<Long> reviewIds = reviews.stream().map(Review::getId).toList();
        return reviewLikeRepository.findLikedReviewIds(viewerId, reviewIds).stream().collect(Collectors.toSet());
    }

    // 곡을 먼저 잠근 뒤 리뷰를 다시 읽어, 락을 기다리는 사이 삭제된 리뷰를 걸러낸다.
    private Review findActiveReviewLockingSong(Long reviewId, String notFoundMessage) {
        Review found = reviewRepository.findByIdAndDeletedAtIsNull(reviewId)
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND, notFoundMessage));
        songService.lockSong(found.getSong().getId());
        return reviewRepository.findByIdForUpdate(reviewId)
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND, notFoundMessage));
    }

    private void validateWriter(Review review, Long userId) {
        if (!review.isWrittenBy(userId)) {
            throw new BusinessException(ErrorCode.FORBIDDEN, "리뷰 작성자만 수정하거나 삭제할 수 있습니다.");
        }
    }
}
