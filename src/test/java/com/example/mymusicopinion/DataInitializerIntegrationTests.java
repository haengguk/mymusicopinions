package com.example.mymusicopinion;

import com.example.mymusicopinion.dto.ItunesResponseDto.ItunesResultDto;
import com.example.mymusicopinion.repositories.PostRepository;
import com.example.mymusicopinion.repositories.ReviewRepository;
import com.example.mymusicopinion.repositories.SongRepository;
import com.example.mymusicopinion.repositories.UserRepository;
import com.example.mymusicopinion.repositories.ActivityRepository;
import com.example.mymusicopinion.repositories.FollowRepository;
import com.example.mymusicopinion.repositories.PostCommentRepository;
import com.example.mymusicopinion.services.MusicSearchService;
import com.example.mymusicopinion.services.SongService;
import com.example.mymusicopinion.support.PostgreSqlIntegrationTest;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

import java.util.List;
import java.util.stream.IntStream;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.when;

@PostgreSqlIntegrationTest
class DataInitializerIntegrationTests {

    @MockitoBean
    private MusicSearchService musicSearchService;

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
    @Autowired
    private PlatformTransactionManager transactionManager;

    @Test
    void seedRunsOnFlywaySchemaWithoutDuplicateReviews() {
        // 곡 수를 적게 두어 사용자·곡 조합이 겹치는 경우를 강제로 만듦
        List<ItunesResultDto> tracks = IntStream.range(0, 3).mapToObj(i -> {
            ItunesResultDto dto = new ItunesResultDto();
            dto.setTrackId(9_000_000_000L + i);
            dto.setTrackName("Seed Song " + i);
            dto.setArtistName("Seed Artist");
            dto.setCollectionName("Seed Album");
            dto.setPrimaryGenreName("Pop");
            dto.setReleaseDate("2020-05-01T07:00:00Z");
            return dto;
        }).toList();
        when(musicSearchService.searchMusic(anyString(), anyString())).thenReturn(tracks);

        DataInitializer initializer = new DataInitializer(userRepository, songRepository, reviewRepository,
                postRepository, postCommentRepository, passwordEncoder, musicSearchService, songService,
                activityRepository, followRepository);

        TransactionTemplate template = new TransactionTemplate(transactionManager);
        Long reviewCount = template.execute(status -> {
            long before = reviewRepository.count();
            initializer.processInitialization();
            reviewRepository.flush();
            status.setRollbackOnly();
            return reviewRepository.count() - before;
        });

        assertThat(reviewCount).isPositive();
    }
}
