package io.github.haengguk.wavespace.services.catalog;

import io.github.haengguk.wavespace.models.Artist;
import io.github.haengguk.wavespace.models.ArtistImageStatus;
import io.github.haengguk.wavespace.models.Song;
import io.github.haengguk.wavespace.repositories.ArtistRepository;
import io.github.haengguk.wavespace.repositories.SongRepository;
import io.github.haengguk.wavespace.services.catalog.ArtistImageSyncService.SyncResult;
import io.github.haengguk.wavespace.services.catalog.WikimediaClient.CommonsFile;
import io.github.haengguk.wavespace.support.PostgreSqlIntegrationTest;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.web.client.HttpClientErrorException;

import java.time.LocalDateTime;
import java.util.Optional;
import java.util.concurrent.atomic.AtomicLong;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.reset;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@PostgreSqlIntegrationTest
class ArtistImageSyncIntegrationTests {

    private static final AtomicLong IDS = new AtomicLong(System.nanoTime() % 1_000_000_000L * 1_000 + 300);
    private static final String CC_BY_SA = "CC BY-SA 4.0";

    @MockitoBean
    private WikimediaClient wikimediaClient;

    @Autowired
    private ArtistImageSyncService syncService;
    @Autowired
    private ArtistImageWriter artistImageWriter;
    @Autowired
    private ArtistRepository artistRepository;
    @Autowired
    private SongRepository songRepository;
    @Autowired
    private JdbcTemplate jdbcTemplate;

    @BeforeEach
    void setUp() {
        reset(wikimediaClient);
        // 다른 테스트의 곡이 후보에 끼어들지 않게 지금 있는 아티스트를 모두 등록하고 확인한 것으로 돌려 둔다.
        artistImageWriter.registerNewArtists(100_000);
        jdbcTemplate.update("update artists set image_status = 'NONE', image_checked_at = now()");
    }

    @Test
    void 곡에_있는_새_아티스트를_등록하고_허용된_라이선스_사진을_저장한다() {
        long artistId = newId();
        saveSong(artistId, "새 가수 " + artistId);
        stubPhoto(artistId, "Q" + artistId, "Photo one.jpg", "김사진", CC_BY_SA);

        SyncResult result = syncService.syncImages();

        assertThat(result.found()).isEqualTo(1);
        Artist artist = artistRepository.findByItunesArtistId(artistId).orElseThrow();
        assertThat(artist.getName()).isEqualTo("새 가수 " + artistId);
        assertThat(artist.getImageStatus()).isEqualTo(ArtistImageStatus.FOUND);
        assertThat(artist.getWikidataId()).isEqualTo("Q" + artistId);
        assertThat(artist.getImageFile()).isEqualTo("Photo one.jpg");
        assertThat(artist.getImageAuthor()).isEqualTo("김사진");
        assertThat(artist.getImageLicense()).isEqualTo(CC_BY_SA);
        assertThat(artist.getImageLicenseUrl()).isEqualTo("https://creativecommons.org/licenses/by-sa/4.0");
        assertThat(artist.getImageCheckedAt()).isNotNull();
    }

    @Test
    void 허용되지_않는_라이선스는_사진을_쓰지_않는다() {
        long artistId = newId();
        saveSong(artistId, "비허용 " + artistId);
        stubPhoto(artistId, "Q" + artistId, "NC photo.jpg", "작성자", "CC BY-NC 4.0");

        syncService.syncImages();

        Artist artist = artistRepository.findByItunesArtistId(artistId).orElseThrow();
        assertThat(artist.getImageStatus()).isEqualTo(ArtistImageStatus.NONE);
        assertThat(artist.getImageFile()).isNull();
        assertThat(artist.getWikidataId()).isEqualTo("Q" + artistId);
    }

    @Test
    void 저작자_표시가_필요한데_작성자를_모르면_쓰지_않는다() {
        long artistId = newId();
        saveSong(artistId, "작성자 없음 " + artistId);
        stubPhoto(artistId, "Q" + artistId, "Anonymous.jpg", "", CC_BY_SA);

        syncService.syncImages();

        assertThat(artistRepository.findByItunesArtistId(artistId).orElseThrow().getImageStatus())
                .isEqualTo(ArtistImageStatus.NONE);
    }

    @Test
    void 작성자를_몰라도_CC0는_쓴다() {
        long artistId = newId();
        saveSong(artistId, "CC0 " + artistId);
        stubPhoto(artistId, "Q" + artistId, "Free.jpg", "", "CC0");

        syncService.syncImages();

        Artist artist = artistRepository.findByItunesArtistId(artistId).orElseThrow();
        assertThat(artist.getImageStatus()).isEqualTo(ArtistImageStatus.FOUND);
        assertThat(artist.getImageAuthor()).isNull();
    }

    @Test
    void ID가_위키데이터에_연결되지_않은_아티스트는_이름으로_찾지_않고_없음으로_둔다() {
        long artistId = newId();
        saveSong(artistId, "연결 없음 " + artistId);
        when(wikimediaClient.findItemByAppleMusicArtistId(artistId)).thenReturn(Optional.empty());

        syncService.syncImages();

        Artist artist = artistRepository.findByItunesArtistId(artistId).orElseThrow();
        assertThat(artist.getImageStatus()).isEqualTo(ArtistImageStatus.NONE);
        assertThat(artist.getWikidataId()).isNull();
        verify(wikimediaClient, never()).findImageFileName(anyString());
        verify(wikimediaClient, never()).findFileLicense(anyString());
    }

    @Test
    void 항목은_있지만_사진_속성이_없으면_파일_라이선스는_묻지_않는다() {
        long artistId = newId();
        saveSong(artistId, "사진 없음 " + artistId);
        when(wikimediaClient.findItemByAppleMusicArtistId(artistId)).thenReturn(Optional.of("Q42"));
        when(wikimediaClient.findImageFileName("Q42")).thenReturn(Optional.empty());

        syncService.syncImages();

        Artist artist = artistRepository.findByItunesArtistId(artistId).orElseThrow();
        assertThat(artist.getImageStatus()).isEqualTo(ArtistImageStatus.NONE);
        assertThat(artist.getWikidataId()).isEqualTo("Q42");
        verify(wikimediaClient, never()).findFileLicense(anyString());
    }

    @Test
    void 호출_제한을_받으면_더_부르지_않고_접으며_상태를_바꾸지_않는다() {
        long first = newId();
        long second = newId();
        saveSong(first, "제한 하나 " + first);
        saveSong(second, "제한 둘 " + second);
        when(wikimediaClient.findItemByAppleMusicArtistId(anyLong())).thenThrow(HttpClientErrorException.create(
                HttpStatus.TOO_MANY_REQUESTS, "Too Many Requests", new HttpHeaders(), new byte[0], null));

        SyncResult result = syncService.syncImages();

        assertThat(result.checked()).isZero();
        verify(wikimediaClient, times(1)).findItemByAppleMusicArtistId(anyLong());
        assertThat(artistRepository.findByItunesArtistId(first).orElseThrow().getImageStatus())
                .isEqualTo(ArtistImageStatus.PENDING);
        assertThat(artistRepository.findByItunesArtistId(second).orElseThrow().getImageStatus())
                .isEqualTo(ArtistImageStatus.PENDING);
    }

    @Test
    void 사진을_찾은_아티스트는_30일_없음은_14일이_지나야_다시_본다() {
        Artist foundRecent = savedArtist(ArtistImageStatus.FOUND, LocalDateTime.now().minusDays(29));
        Artist foundStale = savedArtist(ArtistImageStatus.FOUND, LocalDateTime.now().minusDays(31));
        Artist noneRecent = savedArtist(ArtistImageStatus.NONE, LocalDateTime.now().minusDays(13));
        Artist noneStale = savedArtist(ArtistImageStatus.NONE, LocalDateTime.now().minusDays(15));
        when(wikimediaClient.findItemByAppleMusicArtistId(anyLong())).thenReturn(Optional.empty());

        syncService.syncImages();

        verify(wikimediaClient, never()).findItemByAppleMusicArtistId(foundRecent.getItunesArtistId());
        verify(wikimediaClient, never()).findItemByAppleMusicArtistId(noneRecent.getItunesArtistId());
        verify(wikimediaClient).findItemByAppleMusicArtistId(foundStale.getItunesArtistId());
        verify(wikimediaClient).findItemByAppleMusicArtistId(noneStale.getItunesArtistId());
    }

    @Test
    void 재검사에서_사진이_사라졌거나_라이선스가_바뀌면_저장한_사진을_지운다() {
        Artist artist = savedArtist(ArtistImageStatus.FOUND, LocalDateTime.now().minusDays(40));
        artist.applyFoundImage("Q7", "Old.jpg", "누군가", CC_BY_SA, "https://example.invalid/license",
                LocalDateTime.now().minusDays(40));
        artistRepository.saveAndFlush(artist);
        stubPhoto(artist.getItunesArtistId(), "Q7", "Old.jpg", "누군가", "CC BY-NC-SA 4.0");

        syncService.syncImages();

        Artist reloaded = artistRepository.findByItunesArtistId(artist.getItunesArtistId()).orElseThrow();
        assertThat(reloaded.getImageStatus()).isEqualTo(ArtistImageStatus.NONE);
        assertThat(reloaded.getImageFile()).isNull();
        assertThat(reloaded.getImageAuthor()).isNull();
        assertThat(reloaded.getImageLicense()).isNull();
        assertThat(reloaded.getImageLicenseUrl()).isNull();
    }

    @Test
    void 이미_등록된_아티스트는_다시_등록하지_않는다() {
        long artistId = newId();
        saveSong(artistId, "중복 " + artistId);

        assertThat(artistImageWriter.registerNewArtists(100)).isEqualTo(1);
        assertThat(artistImageWriter.registerNewArtists(100)).isZero();
    }

    private void stubPhoto(long artistId, String wikidataId, String file, String author, String license) {
        when(wikimediaClient.findItemByAppleMusicArtistId(artistId)).thenReturn(Optional.of(wikidataId));
        when(wikimediaClient.findImageFileName(wikidataId)).thenReturn(Optional.of(file));
        when(wikimediaClient.findFileLicense(file)).thenReturn(Optional.of(new CommonsFile(
                file, author, license, "https://creativecommons.org/licenses/by-sa/4.0")));
    }

    private Artist savedArtist(ArtistImageStatus status, LocalDateTime checkedAt) {
        long artistId = newId();
        Artist artist = new Artist(artistId, "기존 " + artistId);
        artist.setImageStatus(status);
        artist.setImageCheckedAt(checkedAt);
        return artistRepository.saveAndFlush(artist);
    }

    private void saveSong(long artistId, String artistName) {
        Song song = new Song();
        song.setItunesTrackId(IDS.incrementAndGet());
        song.setTitle("곡");
        song.setArtist(artistName);
        song.setGenre("K-Pop");
        song.setItunesArtistId(artistId);
        songRepository.saveAndFlush(song);
    }

    private long newId() {
        return IDS.incrementAndGet();
    }
}
