package io.github.haengguk.wavespace.services;

import io.github.haengguk.wavespace.config.CacheConfig;
import io.github.haengguk.wavespace.config.RankingProperties;
import io.github.haengguk.wavespace.dto.RankingItemResponseDto;
import io.github.haengguk.wavespace.models.Album;
import io.github.haengguk.wavespace.models.ReviewTargetType;
import io.github.haengguk.wavespace.models.Song;
import io.github.haengguk.wavespace.repositories.AlbumRepository;
import io.github.haengguk.wavespace.repositories.RankingRepository;
import io.github.haengguk.wavespace.repositories.RankingRepository.RankedTarget;
import io.github.haengguk.wavespace.repositories.RankingRepository.RankingAggregate;
import io.github.haengguk.wavespace.repositories.RankingRepository.RankingFilter;
import io.github.haengguk.wavespace.repositories.SongRepository;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

// 캐시가 프록시로 동작하므로 RankingService 안에서 부르지 않고 별도 빈으로 분리
@Service
public class RankingCalculator {

    static final int MAX_RANK = 100;
    // 같은 곡의 다른 판이 묶이면서 줄어드는 만큼을 감안해 곡만 후보를 넉넉히 읽음
    private static final int SONG_CANDIDATE_LIMIT = MAX_RANK * 3;

    // 대표 곡이 다른 판보다 점수가 낮을 수 있어 묶은 뒤 같은 기준으로 다시 정렬
    private static final Comparator<RankedTarget> SCORE_ORDER = Comparator
            .comparingDouble(RankedTarget::score).reversed()
            .thenComparing(Comparator.comparingLong(RankedTarget::ratingCount).reversed())
            .thenComparingLong(RankedTarget::targetId);

    // 같은 곡 묶음의 대표는 SongDuplicates와 같은 기준(평가 수, 평균, 먼저 저장된 곡)
    private static final Comparator<RankedTarget> REPRESENTATIVE_FIRST = Comparator
            .comparingLong(RankedTarget::ratingCount).reversed()
            .thenComparing(Comparator.comparingDouble(RankedTarget::average).reversed())
            .thenComparingLong(RankedTarget::targetId);

    private final RankingRepository rankingRepository;
    private final SongRepository songRepository;
    private final AlbumRepository albumRepository;
    private final RankingProperties properties;

    public RankingCalculator(RankingRepository rankingRepository, SongRepository songRepository,
            AlbumRepository albumRepository, RankingProperties properties) {
        this.rankingRepository = rankingRepository;
        this.songRepository = songRepository;
        this.albumRepository = albumRepository;
        this.properties = properties;
    }

    @Cacheable(cacheNames = CacheConfig.RANKINGS, key = "#condition")
    @Transactional(readOnly = true)
    public RankingSnapshot calculate(RankingCondition condition) {
        List<String> genreNames = condition.genre() == null
                ? List.of()
                : condition.genre().getItunesGenres().stream()
                        .map(name -> name.toLowerCase(Locale.ROOT))
                        .toList();
        RankingFilter filter = new RankingFilter(condition.yearFrom(), condition.yearTo(), genreNames);
        boolean song = condition.type() == ReviewTargetType.SONG;
        RankingAggregate aggregate = rankingRepository.aggregate(condition.type(), filter, properties.minRatings(),
                properties.priorWeight(), song ? SONG_CANDIDATE_LIMIT : MAX_RANK);

        List<RankingItemResponseDto> items = song
                ? songItems(aggregate.targets())
                : albumItems(aggregate.targets());
        return new RankingSnapshot(items, Math.round(aggregate.globalAverage() * 100.0) / 100.0);
    }

    private List<RankingItemResponseDto> albumItems(List<RankedTarget> targets) {
        Map<Long, Album> albums = albumRepository.findAllById(targets.stream().map(RankedTarget::targetId).toList())
                .stream()
                .collect(Collectors.toMap(Album::getId, Function.identity()));
        List<RankingItemResponseDto> items = new ArrayList<>();
        for (RankedTarget target : targets) {
            Album album = albums.get(target.targetId());
            if (album == null) {
                continue;
            }
            items.add(item(items.size() + 1, ReviewTargetType.ALBUM, album.getItunesCollectionId(), album.getTitle(),
                    album.getArtist(), album.visibleImageUrl(), album.getReleaseYear(), target));
        }
        return List.copyOf(items);
    }

    private List<RankingItemResponseDto> songItems(List<RankedTarget> targets) {
        Map<Long, Song> songs = songRepository.findAllById(targets.stream().map(RankedTarget::targetId).toList())
                .stream()
                .collect(Collectors.toMap(Song::getId, Function.identity()));

        Map<String, RankedTarget> representatives = new LinkedHashMap<>();
        for (RankedTarget target : targets) {
            Song song = songs.get(target.targetId());
            if (song != null) {
                representatives.merge(SongDuplicates.keyOf(song), target,
                        (current, other) -> REPRESENTATIVE_FIRST.compare(other, current) < 0 ? other : current);
            }
        }

        List<RankingItemResponseDto> items = new ArrayList<>();
        for (RankedTarget target : representatives.values().stream().sorted(SCORE_ORDER).limit(MAX_RANK).toList()) {
            Song song = songs.get(target.targetId());
            items.add(item(items.size() + 1, ReviewTargetType.SONG, song.getItunesTrackId(), song.getTitle(),
                    song.getArtist(), song.visibleImageUrl(), song.getReleaseYear(), target));
        }
        return List.copyOf(items);
    }

    private RankingItemResponseDto item(int rank, ReviewTargetType type, Long itunesId, String title, String artist,
            String imageUrl, Integer releaseYear, RankedTarget target) {
        Integer knownYear = releaseYear == null || releaseYear <= 0 ? null : releaseYear;
        return new RankingItemResponseDto(rank, type, itunesId, title, artist, imageUrl, knownYear,
                Math.round(target.average() * 10.0) / 10.0, (int) target.ratingCount());
    }
}
