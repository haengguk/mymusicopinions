package io.github.haengguk.wavespace.models;

import io.github.haengguk.wavespace.dto.ItunesResponseDto.ItunesResultDto;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class ItunesResultCatalogTests {

    @Test
    void 곡_변환은_아티스트_앨범_ID와_스토어_정보를_담는다() {
        ItunesResultDto result = new ItunesResultDto();
        result.setTrackId(11L);
        result.setArtistId(22L);
        result.setCollectionId(33L);
        result.setTrackViewUrl("https://music.apple.com/kr/album/song/33?i=11&uo=4");

        Song song = result.toSong();

        assertThat(song.getItunesArtistId()).isEqualTo(22L);
        assertThat(song.getItunesCollectionId()).isEqualTo(33L);
        assertThat(song.getStoreUrl()).isEqualTo("https://music.apple.com/kr/album/song/33?i=11&uo=4");
        assertThat(song.getStoreCountry()).isEqualTo("KR");
        assertThat(song.getCatalogStatus()).isEqualTo(CatalogStatus.ACTIVE);
        assertThat(song.getMetadataCheckedAt()).isNotNull();
    }

    @Test
    void 스토어_주소가_없거나_국가를_알_수_없으면_스토어_국가는_null이다() {
        ItunesResultDto noUrl = new ItunesResultDto();
        ItunesResultDto odd = new ItunesResultDto();
        odd.setTrackViewUrl("https://music.apple.com/album/song/33");
        ItunesResultDto broken = new ItunesResultDto();
        broken.setTrackViewUrl("not a url ::");

        assertThat(noUrl.storeCountry()).isNull();
        assertThat(odd.storeCountry()).isNull();
        assertThat(broken.storeCountry()).isNull();
    }
}
