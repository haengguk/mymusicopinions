package com.example.mymusicopinion.services;

import com.example.mymusicopinion.config.JwtUtil;
import com.example.mymusicopinion.dto.BoardResponseDto;
import com.example.mymusicopinion.dto.ReviewResponseDto;
import com.example.mymusicopinion.dto.SignupRequestDto;
import com.example.mymusicopinion.dto.UserResponseDto;
import com.example.mymusicopinion.dto.UserSongResponseDto;
import com.example.mymusicopinion.dto.UserUpdateRequestDto;
import com.example.mymusicopinion.models.Favorite;
import com.example.mymusicopinion.models.Post;
import com.example.mymusicopinion.models.PostComment;
import com.example.mymusicopinion.models.Review;
import com.example.mymusicopinion.models.Song;
import com.example.mymusicopinion.models.SongLike;
import com.example.mymusicopinion.models.User;
import com.example.mymusicopinion.repositories.FavoriteRepository;
import com.example.mymusicopinion.repositories.PostCommentRepository;
import com.example.mymusicopinion.repositories.PostRepository;
import com.example.mymusicopinion.repositories.ReviewRepository;
import com.example.mymusicopinion.repositories.SongLikeRepository;
import com.example.mymusicopinion.repositories.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class UserServiceActivityTests {

    @Mock
    private UserRepository userRepository;
    @Mock
    private PasswordEncoder passwordEncoder;
    @Mock
    private JwtUtil jwtUtil;
    @Mock
    private ReviewRepository reviewRepository;
    @Mock
    private PostRepository postRepository;
    @Mock
    private PostCommentRepository postCommentRepository;
    @Mock
    private FavoriteRepository favoriteRepository;
    @Mock
    private SongLikeRepository songLikeRepository;

    @InjectMocks
    private UserService userService;

    private User user;
    private Song song;

    @BeforeEach
    void setUp() {
        user = new User();
        user.setId(1L);
        user.setUsername("musicfan");

        song = new Song();
        song.setId(10L);
        song.setItunesTrackId(1234L);
        song.setTitle("Test Song");
        song.setArtist("Test Artist");
        song.setAverageRating(4.5);
        song.setReviewCount(8);
    }

    @Test
    void 보관한_곡을_최신순으로_응답한다() {
        Favorite favorite = new Favorite(user, song);
        when(favoriteRepository.findByUserOrderByIdDesc(user)).thenReturn(List.of(favorite));

        List<UserSongResponseDto> result = userService.getMyFavorites(user);

        assertThat(result).hasSize(1);
        assertThat(result.get(0).getItunesTrackId()).isEqualTo(1234L);
        assertThat(result.get(0).getTitle()).isEqualTo("Test Song");
    }

    @Test
    void 좋아요한_곡을_최신순으로_응답한다() {
        SongLike songLike = new SongLike(user, song);
        when(songLikeRepository.findByUserOrderByIdDesc(user)).thenReturn(List.of(songLike));

        List<UserSongResponseDto> result = userService.getMyLikedSongs(user);

        assertThat(result).hasSize(1);
        assertThat(result.get(0).getArtist()).isEqualTo("Test Artist");
        assertThat(result.get(0).getAverageRating()).isEqualTo(4.5);
        assertThat(result.get(0).getReviewCount()).isEqualTo(8);
    }

    @Test
    void 소개글만_수정하면_비밀번호는_변경하지_않는다() {
        UserUpdateRequestDto request = new UserUpdateRequestDto();
        request.setBio("새로운 소개");
        when(userRepository.findById(1L)).thenReturn(Optional.of(user));

        UserResponseDto result = userService.updateUserInfo(user, request);

        assertThat(result.getBio()).isEqualTo("새로운 소개");
        verify(passwordEncoder, never()).encode(anyString());
        verify(userRepository).save(user);
    }

    @Test
    void 새_비밀번호를_입력하면_암호화해서_저장한다() {
        UserUpdateRequestDto request = new UserUpdateRequestDto();
        request.setPassword("new-password");
        when(userRepository.findById(1L)).thenReturn(Optional.of(user));
        when(passwordEncoder.encode("new-password")).thenReturn("encoded-password");

        userService.updateUserInfo(user, request);

        assertThat(user.getPassword()).isEqualTo("encoded-password");
        verify(userRepository).save(user);
    }

    @Test
    void 내_리뷰는_곡_정보를_포함한_DTO로_응답한다() {
        Review review = new Review();
        review.setId(20L);
        review.setUser(user);
        review.setSong(song);
        review.setRating((byte) 4);
        review.setComment("좋은 곡");
        when(reviewRepository.findByUserOrderByCreatedAtDesc(user)).thenReturn(List.of(review));

        List<ReviewResponseDto> result = userService.getMyReviews(user);

        assertThat(result).hasSize(1);
        assertThat(result.get(0).getSongTitle()).isEqualTo("Test Song");
        assertThat(result.get(0).getUsername()).isEqualTo("musicfan");
    }

    @Test
    void 내_게시글에는_실제_댓글수를_채워서_응답한다() {
        Post post = new Post();
        post.setId(30L);
        post.setUser(user);
        post.setTitle("테스트 게시글");
        when(postRepository.findByUserOrderByCreatedAtDesc(user)).thenReturn(List.of(post));
        when(postCommentRepository.findByPostId(30L)).thenReturn(List.of(new PostComment(), new PostComment()));

        List<BoardResponseDto> result = userService.getMyPosts(user);

        assertThat(result).hasSize(1);
        assertThat(result.get(0).getCommentCount()).isEqualTo(2);
    }

    @Test
    void 중복된_아이디로는_가입할_수_없다() {
        SignupRequestDto request = new SignupRequestDto();
        request.setUsername("musicfan");
        request.setPassword("1234");
        when(passwordEncoder.encode("1234")).thenReturn("encoded");
        when(userRepository.findByUsername("musicfan")).thenReturn(Optional.of(user));

        assertThatThrownBy(() -> userService.signup(request))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("중복");

        verify(userRepository, never()).save(any(User.class));
    }

    @Test
    void 존재하지_않는_사용자_정보는_수정할_수_없다() {
        UserUpdateRequestDto request = new UserUpdateRequestDto();
        when(userRepository.findById(1L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> userService.updateUserInfo(user, request))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("사용자를 찾을 수 없습니다");

        verify(userRepository, never()).save(any(User.class));
    }
}
