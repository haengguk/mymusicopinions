package com.example.mymusicopinion.services;

import com.example.mymusicopinion.dto.PostCommentRequestDto;
import com.example.mymusicopinion.dto.PostRequestDto;
import com.example.mymusicopinion.dto.ReviewUpdateRequestDto;
import com.example.mymusicopinion.exceptions.ForbiddenException;
import com.example.mymusicopinion.models.Post;
import com.example.mymusicopinion.models.PostComment;
import com.example.mymusicopinion.models.Review;
import com.example.mymusicopinion.models.Song;
import com.example.mymusicopinion.models.User;
import com.example.mymusicopinion.repositories.FavoriteRepository;
import com.example.mymusicopinion.repositories.PostCommentLikeRepository;
import com.example.mymusicopinion.repositories.PostCommentRepository;
import com.example.mymusicopinion.repositories.PostLikeRepository;
import com.example.mymusicopinion.repositories.PostRepository;
import com.example.mymusicopinion.repositories.ReviewLikeRepository;
import com.example.mymusicopinion.repositories.ReviewRepository;
import com.example.mymusicopinion.repositories.SongLikeRepository;
import com.example.mymusicopinion.repositories.SongRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class OwnershipAuthorizationTests {

    @Mock
    private PostRepository postRepository;
    @Mock
    private SongRepository songRepository;
    @Mock
    private PostLikeRepository postLikeRepository;
    @Mock
    private ReviewRepository reviewRepository;
    @Mock
    private ReviewLikeRepository reviewLikeRepository;
    @Mock
    private SongLikeRepository songLikeRepository;
    @Mock
    private FavoriteRepository favoriteRepository;
    @Mock
    private PostCommentRepository postCommentRepository;
    @Mock
    private PostCommentLikeRepository postCommentLikeRepository;
    @Mock
    private SongService songService;

    private PostService postService;
    private ReviewService reviewService;
    private PostCommentService postCommentService;

    @BeforeEach
    void setUp() {
        postService = new PostService(postRepository, songRepository, postLikeRepository);
        reviewService = new ReviewService(reviewRepository, songService, reviewLikeRepository);
        postCommentService = new PostCommentService(
                postRepository, postCommentRepository, postCommentLikeRepository);
    }

    @Test
    void 다른_사용자는_게시글을_수정할_수_없다() {
        User owner = user(1L);
        User other = user(2L);
        Post post = post(10L, owner);
        when(postRepository.findById(10L)).thenReturn(Optional.of(post));

        assertThatThrownBy(() -> postService.updatePostById(10L, new PostRequestDto(), other))
                .isInstanceOf(ForbiddenException.class);

        verify(postRepository, never()).save(any(Post.class));
    }

    @Test
    void 작성자는_게시글을_삭제할_수_있다() {
        User owner = user(1L);
        Post post = post(10L, owner);
        when(postRepository.findById(10L)).thenReturn(Optional.of(post));

        postService.deletePostById(10L, owner);

        verify(postRepository).delete(post);
    }

    @Test
    void 다른_사용자는_리뷰를_삭제할_수_없다() {
        User owner = user(1L);
        User other = user(2L);
        Review review = review(20L, owner);
        when(reviewRepository.findById(20L)).thenReturn(Optional.of(review));

        assertThatThrownBy(() -> reviewService.deleteReview(20L, other))
                .isInstanceOf(ForbiddenException.class);

        verify(reviewRepository, never()).delete(any(Review.class));
    }

    @Test
    void 작성자는_리뷰를_수정할_수_있다() {
        User owner = user(1L);
        Review review = review(20L, owner);
        ReviewUpdateRequestDto request = new ReviewUpdateRequestDto();
        request.setRating(4);
        request.setComment("수정한 리뷰");
        when(reviewRepository.findById(20L)).thenReturn(Optional.of(review));
        when(reviewRepository.save(review)).thenReturn(review);

        reviewService.updateReview(20L, request, owner);

        verify(reviewRepository).save(review);
        verify(songService).updateSongStats(30L);
    }

    @Test
    void 다른_사용자는_댓글을_삭제할_수_없다() {
        User owner = user(1L);
        User other = user(2L);
        Post post = post(10L, owner);
        PostComment comment = comment(40L, post, owner);
        when(postRepository.existsById(10L)).thenReturn(true);
        when(postCommentRepository.findById(40L)).thenReturn(Optional.of(comment));

        assertThatThrownBy(() -> postCommentService.deleteComment(10L, 40L, other))
                .isInstanceOf(ForbiddenException.class);

        verify(postCommentRepository, never()).deleteById(40L);
    }

    @Test
    void 작성자는_댓글을_수정할_수_있다() {
        User owner = user(1L);
        Post post = post(10L, owner);
        PostComment comment = comment(40L, post, owner);
        PostCommentRequestDto request = new PostCommentRequestDto();
        request.setComment("수정한 댓글");
        when(postCommentRepository.findById(40L)).thenReturn(Optional.of(comment));
        when(postCommentRepository.save(comment)).thenReturn(comment);

        postCommentService.updateComment(10L, 40L, request, owner);

        verify(postCommentRepository).save(comment);
    }

    private User user(Long id) {
        User user = new User();
        user.setId(id);
        return user;
    }

    private Post post(Long id, User user) {
        Post post = new Post();
        post.setId(id);
        post.setUser(user);
        return post;
    }

    private Review review(Long id, User user) {
        Song song = new Song();
        song.setId(30L);
        Review review = new Review();
        review.setId(id);
        review.setUser(user);
        review.setSong(song);
        return review;
    }

    private PostComment comment(Long id, Post post, User user) {
        PostComment comment = new PostComment();
        comment.setId(id);
        comment.setPost(post);
        comment.setUser(user);
        return comment;
    }
}
