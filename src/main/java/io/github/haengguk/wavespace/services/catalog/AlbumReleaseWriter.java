package io.github.haengguk.wavespace.services.catalog;

import io.github.haengguk.wavespace.models.Album;
import io.github.haengguk.wavespace.repositories.AlbumRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

// 채우기 결과는 짧은 트랜잭션으로 반영. 그 사이 들어온 리뷰 통계를 덮어쓰지 않도록 앨범 행 잠금
@Service
public class AlbumReleaseWriter {

    private final AlbumRepository albumRepository;

    public AlbumReleaseWriter(AlbumRepository albumRepository) {
        this.albumRepository = albumRepository;
    }

    // fresh에 없는 앨범은 확인 시각만 남겨 재조회 간격 뒤로 미룸. 반환값은 발매일이 새로 채워진 앨범 수
    @Transactional
    public int apply(List<Long> checkedCollectionIds, Map<Long, Album> fresh, LocalDateTime checkedAt) {
        int filled = 0;
        for (Album album : albumRepository.findByItunesCollectionIdInForUpdate(checkedCollectionIds)) {
            Album latest = fresh.get(album.getItunesCollectionId());
            if (latest == null) {
                album.setMetadataCheckedAt(checkedAt);
                continue;
            }
            boolean wasEmpty = album.getReleaseDate() == null;
            album.fillRelease(latest, checkedAt);
            if (wasEmpty && album.getReleaseDate() != null) {
                filled++;
            }
        }
        return filled;
    }
}
