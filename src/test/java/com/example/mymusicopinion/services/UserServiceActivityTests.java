package com.example.mymusicopinion.services;

import com.example.mymusicopinion.config.JwtUtil;
import com.example.mymusicopinion.dto.UserSongResponseDto;
import com.example.mymusicopinion.models.Favorite;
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

import static org.assertj.core.api.Assertions.assertThat;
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
}
