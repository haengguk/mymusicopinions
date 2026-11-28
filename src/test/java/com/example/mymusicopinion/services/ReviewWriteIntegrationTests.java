package com.example.mymusicopinion.services;

import com.example.mymusicopinion.dto.ReviewRequestDto;
import com.example.mymusicopinion.dto.ReviewUpdateRequestDto;
import com.example.mymusicopinion.exceptions.ConflictException;
import com.example.mymusicopinion.models.Review;
import com.example.mymusicopinion.models.Song;
import com.example.mymusicopinion.models.User;
import com.example.mymusicopinion.repositories.ReviewRepository;
import com.example.mymusicopinion.repositories.SongRepository;
import com.example.mymusicopinion.repositories.UserRepository;
import com.example.mymusicopinion.support.PostgreSqlIntegrationTest;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.dao.DataIntegrityViolationException;

import java.util.concurrent.atomic.AtomicLong;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@PostgreSqlIntegrationTest
class ReviewWriteIntegrationTests {

    private static final AtomicLong SEQUENCE = new AtomicLong(System.nanoTime());

    @Autowired
    private ReviewService reviewService;
    @Autowired
    private ReviewRepository reviewRepository;
    @Autowired
    private SongRepository songRepository;
    @Autowired
    private UserRepository userRepository;

    private User author;

    @BeforeEach
    void setUp() {
        author = userRepository.save(new User("review-writer-" + SEQUENCE.incrementAndGet(), "encoded"));
    }

    @Test
    void 리뷰_수정이_DB와_곡_통계에_반영된다() {
        Review review = reviewService.addReview(reviewRequest(SEQUENCE.incrementAndGet(), 2), author);

        ReviewUpdateRequestDto update = new ReviewUpdateRequestDto();
        update.setRating(5);
        update.setComment("다시 들으니 더 좋다");
        reviewService.updateReview(review.getId(), update, author);

        Review reloaded = reviewRepository.findById(review.getId()).orElseThrow();
        assertThat(reloaded.getRating()).isEqualTo((byte) 5);
        assertThat(reloaded.getComment()).isEqualTo("다시 들으니 더 좋다");

        Song song = songRepository.findById(reloaded.getSong().getId()).orElseThrow();
        assertThat(song.getAverageRating()).isEqualTo(5.0);
        assertThat(song.getReviewCount()).isEqualTo(1);
    }

    @Test
    void 리뷰_삭제가_DB와_곡_통계에_반영된다() {
        Review review = reviewService.addReview(reviewRequest(SEQUENCE.incrementAndGet(), 4), author);
        Long songId = review.getSong().getId();

        reviewService.deleteReview(review.getId(), author);

        assertThat(reviewRepository.existsById(review.getId())).isFalse();
        Song song = songRepository.findById(songId).orElseThrow();
        assertThat(song.getReviewCount()).isZero();
        assertThat(song.getAverageRating()).isZero();
    }

    @Test
    void 같은_곡에_리뷰를_두_번_쓰면_충돌로_거절한다() {
        long trackId = SEQUENCE.incrementAndGet();
        reviewService.addReview(reviewRequest(trackId, 3), author);

        assertThatThrownBy(() -> reviewService.addReview(reviewRequest(trackId, 5), author))
                .isInstanceOf(ConflictException.class);
        assertThat(reviewRepository.findByUserOrderByCreatedAtDesc(author)).hasSize(1);
    }

    @Test
    void DB_유니크_제약이_같은_사용자의_중복_리뷰를_막는다() {
        Review first = reviewService.addReview(reviewRequest(SEQUENCE.incrementAndGet(), 3), author);

        Review duplicate = new Review();
        duplicate.setSong(first.getSong());
        duplicate.setUser(author);
        duplicate.setRating((byte) 1);

        assertThatThrownBy(() -> reviewRepository.saveAndFlush(duplicate))
                .isInstanceOf(DataIntegrityViolationException.class);
    }

    private ReviewRequestDto reviewRequest(long itunesTrackId, int rating) {
        ReviewRequestDto request = new ReviewRequestDto();
        request.setItunesTrackId(itunesTrackId);
        request.setTitle("Test Song " + itunesTrackId);
        request.setArtist("Test Artist");
        request.setRating(rating);
        request.setComment("첫 감상");
        return request;
    }
}
