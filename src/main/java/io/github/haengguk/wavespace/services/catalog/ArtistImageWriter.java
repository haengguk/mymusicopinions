package io.github.haengguk.wavespace.services.catalog;

import io.github.haengguk.wavespace.dto.ArtistSeed;
import io.github.haengguk.wavespace.models.Artist;
import io.github.haengguk.wavespace.repositories.ArtistRepository;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

// 외부 조회가 끝난 뒤 아티스트 행을 짧은 트랜잭션으로 반영한다.
@Service
public class ArtistImageWriter {

    // 조회로 알아낸 사진 정보. FOUND이면 파일과 크레딧 값이 모두 있다.
    public record ImageLookup(String wikidataId, String file, String author, String licenseName, String licenseUrl) {
        public boolean found() {
            return file != null;
        }

        public static ImageLookup none(String wikidataId) {
            return new ImageLookup(wikidataId, null, null, null, null);
        }
    }

    private final ArtistRepository artistRepository;

    public ArtistImageWriter(ArtistRepository artistRepository) {
        this.artistRepository = artistRepository;
    }

    // 곡에는 있지만 아직 artists에 없는 아티스트를 PENDING으로 등록한다. 반환값은 등록한 수
    @Transactional
    public int registerNewArtists(int limit) {
        List<ArtistSeed> seeds = artistRepository.findUnregistered(PageRequest.of(0, limit));
        artistRepository.saveAll(seeds.stream().map(seed -> new Artist(seed.itunesArtistId(), seed.name())).toList());
        return seeds.size();
    }

    @Transactional
    public void record(Long artistId, ImageLookup lookup, LocalDateTime checkedAt) {
        Artist artist = artistRepository.findById(artistId).orElseThrow();
        if (lookup.found()) {
            artist.applyFoundImage(lookup.wikidataId(), lookup.file(), lookup.author(), lookup.licenseName(),
                    lookup.licenseUrl(), checkedAt);
        } else {
            artist.applyNoImage(lookup.wikidataId(), checkedAt);
        }
    }
}
