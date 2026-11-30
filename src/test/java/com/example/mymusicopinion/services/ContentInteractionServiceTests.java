package com.example.mymusicopinion.services;

import com.example.mymusicopinion.dto.SongStatusResponseDto;
import com.example.mymusicopinion.models.Favorite;
import com.example.mymusicopinion.models.Post;
import com.example.mymusicopinion.models.PostComment;
import com.example.mymusicopinion.models.PostCommentLike;
import com.example.mymusicopinion.models.PostLike;
import com.example.mymusicopinion.models.Review;
import com.example.mymusicopinion.models.ReviewLike;
import com.example.mymusicopinion.models.Song;
import com.example.mymusicopinion.models.SongLike;
import com.example.mymusicopinion.models.User;
import com.example.mymusicopinion.repositories.ActivityRepository;
import com.example.mymusicopinion.repositories.AlbumRepository;
import com.example.mymusicopinion.repositories.FavoriteRepository;
import com.example.mymusicopinion.repositories.PostCommentLikeRepository;
import com.example.mymusicopinion.repositories.PostCommentRepository;
import com.example.mymusicopinion.repositories.PostLikeRepository;
import com.example.mymusicopinion.repositories.PostRepository;
import com.example.mymusicopinion.repositories.ReviewLikeRepository;
import com.example.mymusicopinion.repositories.ReviewRepository;
import com.example.mymusicopinion.repositories.ReviewStats;
import com.example.mymusicopinion.repositories.SongLikeRepository;
import com.example.mymusicopinion.repositories.SongRepository;
import com.example.mymusicopinion.repositories.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.transaction.support.TransactionTemplate;

import java.math.BigDecimal;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ContentInteractionServiceTests {

    @Mock
    private ActivityRepository activityRepository;
    @Mock
    private SongRepository songRepository;
    @Mock
    private MusicSearchService musicSearchService;
    @Mock
    private TransactionTemplate transactionTemplate;
    @Mock
    private UserRepository userRepository;
    @Mock
    private SongLikeRepository songLikeRepository;
    @Mock
    private FavoriteRepository favoriteRepository;
    @Mock
    private ReviewRepository reviewRepository;
    @Mock
    private ReviewLikeRepository reviewLikeRepository;
    @Mock
    private PostRepository postRepository;
    @Mock
    private PostLikeRepository postLikeRepository;
    @Mock
    private PostCommentRepository postCommentRepository;
    @Mock
    private PostCommentLikeRepository postCommentLikeRepository;

    private SongService songService;
    private ReviewService reviewService;
    private PostService postService;
    private PostCommentService postCommentService;
    private User user;
    private Song song;

    @BeforeEach
    void setUp() {
        songService = new SongService(songRepository, songLikeRepository, favoriteRepository, reviewRepository,
                musicSearchService, userRepository);
        reviewService = new ReviewService(reviewRepository, songService, reviewLikeRepository, transactionTemplate,
                userRepository, activityRepository,
                mock(AlbumService.class), mock(AlbumRepository.class), mock(NotificationService.class));
        postService = new PostService(postRepository, songService, postLikeRepository, userRepository, transactionTemplate,
                activityRepository, mock(NotificationService.class));
        postCommentService = new PostCommentService(postRepository, postCommentRepository, postCommentLikeRepository,
                userRepository, mock(NotificationService.class));

        user = new User();
        user.setId(1L);
        lenient().when(userRepository.getReferenceById(1L)).thenReturn(user);
        song = new Song();
        song.setId(10L);
    }

    @Test
    void 곡_좋아요가_없으면_추가하고_개수를_증가시킨다() {
        song.increaseLikeCount();
        song.increaseLikeCount();
        when(songRepository.findByIdForUpdate(10L)).thenReturn(Optional.of(song));
        when(songLikeRepository.findBySongAndUser(song, user)).thenReturn(Optional.empty());

        songService.toggleSongLike(10L, user.getId());

        assertThat(song.getLikeCount()).isEqualTo(3);
        verify(songLikeRepository).save(any(SongLike.class));
    }

    @Test
    void 곡_좋아요를_취소해도_개수는_음수가_되지_않는다() {
        SongLike existingLike = new SongLike(user, song);
        when(songRepository.findByIdForUpdate(10L)).thenReturn(Optional.of(song));
        when(songLikeRepository.findBySongAndUser(song, user)).thenReturn(Optional.of(existingLike));

        songService.toggleSongLike(10L, user.getId());

        assertThat(song.getLikeCount()).isZero();
        verify(songLikeRepository).delete(existingLike);
        verify(songLikeRepository, never()).save(any(SongLike.class));
    }

    @Test
    void 보관하지_않은_곡은_보관함에_추가한다() {
        when(songRepository.findByIdForUpdate(10L)).thenReturn(Optional.of(song));
        when(favoriteRepository.findBySongAndUser(song, user)).thenReturn(Optional.empty());

        songService.toggleFavorite(10L, user.getId());

        verify(favoriteRepository).save(any(Favorite.class));
    }

    @Test
    void 이미_보관한_곡은_보관함에서_제거한다() {
        Favorite favorite = new Favorite(user, song);
        when(songRepository.findByIdForUpdate(10L)).thenReturn(Optional.of(song));
        when(favoriteRepository.findBySongAndUser(song, user)).thenReturn(Optional.of(favorite));

        songService.toggleFavorite(10L, user.getId());

        verify(favoriteRepository).delete(favorite);
    }

    @Test
    void 곡_상태는_좋아요_보관_리뷰_여부를_함께_반환한다() {
        when(songRepository.findById(10L)).thenReturn(Optional.of(song));
        when(songLikeRepository.existsBySongIdAndUserId(10L, 1L)).thenReturn(true);
        when(favoriteRepository.existsBySongIdAndUserId(10L, 1L)).thenReturn(false);
        when(reviewRepository.findBySongIdAndUserIdAndDeletedAtIsNull(10L, 1L))
                .thenReturn(Optional.of(review((byte) 4)));

        SongStatusResponseDto result = songService.getSongStatus(10L, user.getId());

        assertThat(result.isLiked()).isTrue();
        assertThat(result.isFavorited()).isFalse();
        assertThat(result.isReviewed()).isTrue();
        assertThat(result.getMyReview().getRating()).isEqualByComparingTo("4");
    }

    @Test
    void 리뷰_통계는_개수와_소수점_첫째자리_평균을_저장한다() {
        when(songRepository.findByIdForUpdate(10L)).thenReturn(Optional.of(song));
        when(reviewRepository.findStatsBySongId(10L)).thenReturn(new ReviewStats(3L, 28.0 / 3));

        songService.updateSongStats(10L);

        assertThat(song.getReviewCount()).isEqualTo(3);
        assertThat(song.getAverageRating()).isEqualTo(4.7);
    }

    @Test
    void 리뷰가_모두_삭제되면_통계를_0으로_되돌린다() {
        song.applyReviewStats(2, 3.5);
        when(songRepository.findByIdForUpdate(10L)).thenReturn(Optional.of(song));
        when(reviewRepository.findStatsBySongId(10L)).thenReturn(new ReviewStats(0L, null));

        songService.updateSongStats(10L);

        assertThat(song.getReviewCount()).isZero();
        assertThat(song.getAverageRating()).isZero();
    }

    @Test
    void 게시글_좋아요는_추가와_개수_증가를_같이_처리한다() {
        Post post = new Post();
        post.setId(20L);
        post.increaseLikeCount();
        when(postRepository.findByIdForUpdate(20L)).thenReturn(Optional.of(post));
        when(postLikeRepository.findByUserAndPost(user, post)).thenReturn(Optional.empty());

        postService.togglePostLike(20L, user.getId());

        assertThat(post.getLikeCount()).isEqualTo(2);
        verify(postLikeRepository).save(any(PostLike.class));
    }

    @Test
    void 리뷰_좋아요를_취소하면_개수를_감소시킨다() {
        Review review = review((byte) 5);
        review.setId(30L);
        review.increaseLikeCount();
        review.increaseLikeCount();
        review.increaseLikeCount();
        ReviewLike existingLike = new ReviewLike(user, review);
        when(reviewRepository.findByIdForUpdate(30L)).thenReturn(Optional.of(review));
        when(reviewLikeRepository.findByReviewAndUser(review, user)).thenReturn(Optional.of(existingLike));

        reviewService.toggleReviewLike(30L, user.getId());

        assertThat(review.getLikeCount()).isEqualTo(2);
        verify(reviewLikeRepository).delete(existingLike);
    }

    @Test
    void 댓글_좋아요가_없으면_추가하고_개수를_증가시킨다() {
        PostComment comment = new PostComment();
        comment.setId(40L);
        when(postCommentRepository.findByIdForUpdate(40L)).thenReturn(Optional.of(comment));
        when(postCommentLikeRepository.findByUserAndPostComment(user, comment)).thenReturn(Optional.empty());

        postCommentService.toggleCommentLike(40L, user.getId());

        assertThat(comment.getLikeCount()).isEqualTo(1);
        verify(postCommentLikeRepository).save(any(PostCommentLike.class));
    }

    private Review review(byte rating) {
        Review review = new Review();
        review.setSong(song);
        review.setRating(BigDecimal.valueOf(rating));
        return review;
    }
}
