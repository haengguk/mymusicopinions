package io.github.haengguk.wavespace.controllers;

import io.github.haengguk.wavespace.models.Post;
import io.github.haengguk.wavespace.models.PostCategory;
import io.github.haengguk.wavespace.models.Song;
import io.github.haengguk.wavespace.models.User;
import io.github.haengguk.wavespace.repositories.PostRepository;
import io.github.haengguk.wavespace.repositories.SongRepository;
import io.github.haengguk.wavespace.repositories.UserRepository;
import io.github.haengguk.wavespace.support.PostgreSqlIntegrationTest;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.test.web.servlet.MockMvc;

import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.atomic.AtomicLong;

import static org.hamcrest.Matchers.lessThanOrEqualTo;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@PostgreSqlIntegrationTest
class BoardPopularSongsApiIntegrationTests {

    private static final AtomicLong SEQUENCE = new AtomicLong(System.nanoTime());
    // 다른 테스트가 만든 추천글보다 항상 앞서도록 큰 수를 쓴다.
    private static final int BASE_POSTS = 40;

    @Autowired
    private MockMvc mockMvc;
    @Autowired
    private PostRepository postRepository;
    @Autowired
    private SongRepository songRepository;
    @Autowired
    private UserRepository userRepository;

    @Test
    void 비로그인도_추천글이_많은_곡을_추천글_수_순으로_받고_삭제글과_자유글은_세지_않는다() throws Exception {
        User author = userRepository.save(new User("popular-songs-" + SEQUENCE.incrementAndGet(), "encoded"));
        Song top = saveSong();
        Song second = saveSong();
        Song onlyFree = saveSong();
        savePosts(author, top, PostCategory.RECOMMEND, BASE_POSTS + 1, false);
        savePosts(author, second, PostCategory.RECOMMEND, BASE_POSTS, false);
        savePosts(author, second, PostCategory.RECOMMEND, 5, true);
        savePosts(author, onlyFree, PostCategory.FREE, BASE_POSTS + 10, false);

        mockMvc.perform(get("/api/board/popular-songs").param("size", "10"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].songId").value(top.getId()))
                .andExpect(jsonPath("$[0].postCount").value(BASE_POSTS + 1))
                .andExpect(jsonPath("$[0].title").value(top.getTitle()))
                .andExpect(jsonPath("$[0].itunesTrackId").value(top.getItunesTrackId()))
                .andExpect(jsonPath("$[1].songId").value(second.getId()))
                .andExpect(jsonPath("$[1].postCount").value(BASE_POSTS))
                .andExpect(jsonPath("$[?(@.songId == " + onlyFree.getId() + ")]").isEmpty());
    }

    @Test
    void 개수는_1에서_10으로_제한된다() throws Exception {
        mockMvc.perform(get("/api/board/popular-songs"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(lessThanOrEqualTo(5)));
        mockMvc.perform(get("/api/board/popular-songs").param("size", "500"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(lessThanOrEqualTo(10)));
        mockMvc.perform(get("/api/board/popular-songs").param("size", "0"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(lessThanOrEqualTo(1)));
    }

    private Song saveSong() {
        long sequence = SEQUENCE.incrementAndGet();
        Song song = new Song();
        song.setItunesTrackId(sequence);
        song.setTitle("추천 곡 " + sequence);
        song.setArtist("가수");
        return songRepository.save(song);
    }

    private void savePosts(User author, Song song, PostCategory category, int count, boolean deleted) {
        List<Post> posts = new ArrayList<>();
        for (int index = 0; index < count; index++) {
            Post post = new Post();
            post.setTitle("글 " + index);
            post.setContent("내용");
            post.setUser(author);
            post.setSong(song);
            post.setCategory(category);
            if (deleted) {
                post.markDeleted();
            }
            posts.add(post);
        }
        postRepository.saveAll(posts);
    }
}
