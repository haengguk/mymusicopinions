package io.github.haengguk.wavespace.services;

import io.github.haengguk.wavespace.DataInitializer;
import io.github.haengguk.wavespace.dto.ItunesResponseDto.ItunesResultDto;
import io.github.haengguk.wavespace.models.Post;
import io.github.haengguk.wavespace.models.PostCategory;
import io.github.haengguk.wavespace.models.Review;
import io.github.haengguk.wavespace.repositories.ActivityRepository;
import io.github.haengguk.wavespace.repositories.FollowRepository;
import io.github.haengguk.wavespace.repositories.PostCommentRepository;
import io.github.haengguk.wavespace.repositories.PostRepository;
import io.github.haengguk.wavespace.repositories.ReviewRepository;
import io.github.haengguk.wavespace.repositories.SongRepository;
import io.github.haengguk.wavespace.repositories.UserRepository;
import io.github.haengguk.wavespace.support.PostgreSqlIntegrationTest;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.bean.override.mockito.MockitoBean;

import java.util.ArrayList;
import java.util.List;
import java.util.Set;
import java.util.concurrent.atomic.AtomicLong;
import java.util.stream.Collectors;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.when;

@PostgreSqlIntegrationTest
class DataInitializerSeedIntegrationTests {

    private static final AtomicLong TRACK_SEQUENCE = new AtomicLong(System.nanoTime());

    @Autowired
    private UserRepository userRepository;
    @Autowired
    private SongRepository songRepository;
    @Autowired
    private ReviewRepository reviewRepository;
    @Autowired
    private PostRepository postRepository;
    @Autowired
    private PostCommentRepository postCommentRepository;
    @Autowired
    private ActivityRepository activityRepository;
    @Autowired
    private FollowRepository followRepository;
    @Autowired
    private PasswordEncoder passwordEncoder;
    @Autowired
    private SongService songService;

    @MockitoBean
    private MusicSearchService musicSearchService;

    @Test
    void 시드는_사용자_리뷰_추천글_댓글을_서로_연결해_만든다() {
        when(musicSearchService.searchMusic(anyString(), anyString())).thenAnswer(invocation -> tracks());
        DataInitializer initializer = new DataInitializer(userRepository, songRepository, reviewRepository,
                postRepository, postCommentRepository, passwordEncoder, musicSearchService, songService,
                activityRepository, followRepository);

        initializer.processInitialization();

        Set<Long> seededUserIds = userRepository.findAll().stream()
                .filter(user -> user.getBio() != null && user.isOnboardingCompleted())
                .map(user -> user.getId())
                .collect(Collectors.toSet());
        assertThat(seededUserIds).hasSizeBetween(10, 14);

        List<Review> reviews = reviewRepository.findAll().stream()
                .filter(review -> seededUserIds.contains(review.getUser().getId()))
                .toList();
        assertThat(reviews).extracting(Review::getRatingHalf).contains((byte) 10).containsAnyOf((byte) 1, (byte) 2, (byte) 3);
        assertThat(reviews).extracting(Review::getRatingHalf).anyMatch(half -> half % 2 == 1);
        assertThat(reviews).extracting(Review::getComment)
                .filteredOn(comment -> comment != null)
                .isNotEmpty()
                .allSatisfy(comment -> assertThat(comment).isNotBlank());

        List<Post> posts = postRepository.findAll().stream()
                .filter(post -> seededUserIds.contains(post.getUser().getId()))
                .toList();
        assertThat(posts).filteredOn(post -> post.getCategory() == PostCategory.RECOMMEND)
                .isNotEmpty()
                .allSatisfy(post -> assertThat(post.getSong()).isNotNull());
        assertThat(posts).filteredOn(post -> post.getCategory() == PostCategory.FREE)
                .allSatisfy(post -> assertThat(post.getSong()).isNull());
        assertThat(posts).anySatisfy(post -> assertThat(post.getCommentCount()).isPositive());
    }

    private List<ItunesResultDto> tracks() {
        List<ItunesResultDto> results = new ArrayList<>();
        for (int index = 0; index < 6; index++) {
            long trackId = TRACK_SEQUENCE.incrementAndGet();
            ItunesResultDto result = new ItunesResultDto();
            result.setTrackId(trackId);
            result.setTrackName("Seed Song " + trackId);
            result.setArtistName("Seed Artist");
            result.setCollectionName("Seed Album");
            result.setPrimaryGenreName("Pop");
            result.setReleaseDate("2020-05-01T07:00:00Z");
            result.setTrackTimeMillis(200_000L);
            results.add(result);
        }
        return results;
    }
}
