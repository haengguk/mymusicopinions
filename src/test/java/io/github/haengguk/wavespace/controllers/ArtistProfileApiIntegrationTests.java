package io.github.haengguk.wavespace.controllers;

import io.github.haengguk.wavespace.models.Artist;
import io.github.haengguk.wavespace.models.ArtistImageStatus;
import io.github.haengguk.wavespace.models.Song;
import io.github.haengguk.wavespace.repositories.ArtistRepository;
import io.github.haengguk.wavespace.repositories.SongRepository;
import io.github.haengguk.wavespace.support.PostgreSqlIntegrationTest;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.test.web.servlet.MockMvc;

import java.time.LocalDateTime;
import java.util.concurrent.atomic.AtomicLong;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@PostgreSqlIntegrationTest
class ArtistProfileApiIntegrationTests {

    private static final AtomicLong SEQUENCE = new AtomicLong(System.nanoTime() % 1_000_000_000L * 1_000 + 700);

    @Autowired
    private MockMvc mockMvc;
    @Autowired
    private SongRepository songRepository;
    @Autowired
    private ArtistRepository artistRepository;

    @Test
    void 비로그인도_이름으로_찾은_아티스트의_사진과_크레딧을_받는다() throws Exception {
        String name = "사진 가수 " + SEQUENCE.incrementAndGet();
        long artistId = SEQUENCE.incrementAndGet();
        saveSong(name, artistId);
        saveArtist(artistId, name, ArtistImageStatus.FOUND);

        mockMvc.perform(get("/api/artists/{name}/profile", name))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.itunesArtistId").value(artistId))
                .andExpect(jsonPath("$.name").value(name))
                .andExpect(jsonPath("$.image.fileName").value("Artist photo.jpg"))
                .andExpect(jsonPath("$.image.author").value("김사진"))
                .andExpect(jsonPath("$.image.license").value("CC BY-SA 4.0"))
                .andExpect(jsonPath("$.image.licenseUrl").value("https://creativecommons.org/licenses/by-sa/4.0"));
    }

    @Test
    void 같은_이름이_여러_ID에_걸리면_곡이_가장_많은_ID를_고른다() throws Exception {
        String name = "동명 가수 " + SEQUENCE.incrementAndGet();
        long common = SEQUENCE.incrementAndGet();
        long rare = SEQUENCE.incrementAndGet();
        saveSong(name, common);
        saveSong(name, common);
        saveSong(name, rare);

        mockMvc.perform(get("/api/artists/{name}/profile", name))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.itunesArtistId").value(common));
    }

    @Test
    void 아티스트_ID를_넘기면_이름_대신_그_ID로_찾는다() throws Exception {
        String name = "ID 가수 " + SEQUENCE.incrementAndGet();
        long artistId = SEQUENCE.incrementAndGet();
        saveArtist(artistId, name, ArtistImageStatus.FOUND);

        mockMvc.perform(get("/api/artists/{name}/profile", "다른 표기").param("artistId", String.valueOf(artistId)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.itunesArtistId").value(artistId))
                .andExpect(jsonPath("$.name").value(name))
                .andExpect(jsonPath("$.image.fileName").value("Artist photo.jpg"));
    }

    @Test
    void 사진이_없는_아티스트는_image가_null이다() throws Exception {
        String name = "사진 없는 가수 " + SEQUENCE.incrementAndGet();
        long artistId = SEQUENCE.incrementAndGet();
        saveSong(name, artistId);
        saveArtist(artistId, name, ArtistImageStatus.NONE);

        mockMvc.perform(get("/api/artists/{name}/profile", name))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.itunesArtistId").value(artistId))
                .andExpect(jsonPath("$.image").doesNotExist());
    }

    @Test
    void 아직_확인하지_않은_아티스트와_모르는_아티스트도_200으로_image가_null이다() throws Exception {
        String pending = "대기 가수 " + SEQUENCE.incrementAndGet();
        long pendingId = SEQUENCE.incrementAndGet();
        saveSong(pending, pendingId);
        saveArtist(pendingId, pending, ArtistImageStatus.PENDING);

        mockMvc.perform(get("/api/artists/{name}/profile", pending))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.image").doesNotExist());
        mockMvc.perform(get("/api/artists/{name}/profile", "모르는 가수 " + SEQUENCE.incrementAndGet()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.itunesArtistId").doesNotExist())
                .andExpect(jsonPath("$.image").doesNotExist());
    }

    private void saveSong(String artist, long artistId) {
        Song song = new Song();
        song.setItunesTrackId(SEQUENCE.incrementAndGet());
        song.setTitle("곡");
        song.setArtist(artist);
        song.setItunesArtistId(artistId);
        songRepository.save(song);
    }

    private void saveArtist(long artistId, String name, ArtistImageStatus status) {
        Artist artist = new Artist(artistId, name);
        if (status == ArtistImageStatus.FOUND) {
            artist.applyFoundImage("Q1", "Artist photo.jpg", "김사진", "CC BY-SA 4.0",
                    "https://creativecommons.org/licenses/by-sa/4.0", LocalDateTime.now());
        } else {
            artist.setImageStatus(status);
        }
        artistRepository.save(artist);
    }
}
