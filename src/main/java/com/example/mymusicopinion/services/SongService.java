package com.example.mymusicopinion.services;

import com.example.mymusicopinion.dto.SongRequestDto;
import com.example.mymusicopinion.dto.SongStatusResponseDto;
import com.example.mymusicopinion.exceptions.BusinessException;
import com.example.mymusicopinion.exceptions.ErrorCode;
import com.example.mymusicopinion.models.Favorite;
import com.example.mymusicopinion.models.Song;
import com.example.mymusicopinion.models.SongLike;
import com.example.mymusicopinion.models.User;
import com.example.mymusicopinion.repositories.FavoriteRepository;
import com.example.mymusicopinion.repositories.ReviewRepository;
import com.example.mymusicopinion.repositories.ReviewStats;
import com.example.mymusicopinion.repositories.SongLikeRepository;
import com.example.mymusicopinion.repositories.SongRepository;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;

@Service
@Transactional(readOnly = true)
public class SongService {
    private final SongRepository songRepository;
    private final SongLikeRepository songLikeRepository;
    private final FavoriteRepository favoriteRepository;
    private final ReviewRepository reviewRepository;
    private final MusicSearchService musicSearchService;

    public SongService(
            SongRepository songRepository,
            SongLikeRepository songLikeRepository,
            FavoriteRepository favoriteRepository,
            ReviewRepository reviewRepository,
            MusicSearchService musicSearchService) {
        this.songRepository = songRepository;
        this.songLikeRepository = songLikeRepository;
        this.favoriteRepository = favoriteRepository;
        this.reviewRepository = reviewRepository;
        this.musicSearchService = musicSearchService;
    }

    // 외부 조회와 곡 저장을 각각 짧은 트랜잭션으로 처리하려고 호출자의 트랜잭션 밖에서만 실행한다.
    @Transactional(propagation = Propagation.NEVER)
    public Song findOrCreate(Long itunesTrackId) {
        Optional<Song> existing = songRepository.findByItunesTrackId(itunesTrackId);
        if (existing.isPresent()) {
            return existing.get();
        }

        // 곡 정보는 클라이언트가 보낸 값을 믿지 않고 iTunes에서 직접 가져온다.
        Song newSong = musicSearchService.lookupTrack(itunesTrackId)
                .orElseThrow(() -> new BusinessException(ErrorCode.BAD_REQUEST, "존재하지 않는 곡입니다."))
                .toSong();
        try {
            return songRepository.saveAndFlush(newSong);
        } catch (DataIntegrityViolationException e) {
            // 동시에 같은 곡을 만든 요청이 먼저 저장했으면 그 곡을 사용한다.
            return songRepository.findByItunesTrackId(itunesTrackId).orElseThrow(() -> e);
        }
    }

    public Song addSong(String title, String artist, String genre, int releaseYear) {
        Optional<Song> existingSong = songRepository.findAll()
                .stream()
                .filter(song -> song.getTitle().equals(title) &&
                        song.getTitle().equals(title))
                .findFirst();
        if (existingSong.isPresent()) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "이미 등록된 노래입니다");
        }

        Song song = new Song();
        song.setTitle(title);
        song.setArtist(artist);
        song.setGenre(genre);
        song.setReleaseYear(releaseYear);

        return songRepository.save(song);
    }

    public List<Song> getAllSongs() {
        return songRepository.findAll();
    }

    public Song getSongById(Long id) {
        return songRepository.findById(id)
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND, "해당 노래가 없습니다"));
    }

    public Optional<Song> getSongByItunesId(Long itunesTrackId) {
        return songRepository.findByItunesTrackId(itunesTrackId);
    }

    public void deleteSongById(Long id) {
        if (!songRepository.existsById(id)) {
            throw new BusinessException(ErrorCode.NOT_FOUND, "해당 노래가 없습니다.");
        }

        songRepository.deleteById(id);
    }

    public Song updateSongById(Long id, SongRequestDto songRequestDto) {
        Song existingSong = songRepository.findById(id)
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND, "해당 노래가 없습니다"));

        existingSong.setTitle(songRequestDto.getTitle());
        existingSong.setArtist(songRequestDto.getArtist());
        existingSong.setGenre(songRequestDto.getGenre());
        existingSong.setReleaseYear(songRequestDto.getReleaseYear());

        return songRepository.save(existingSong);
    }

    public Page<Song> getSongs(Pageable pageable) {
        return songRepository.findAll(pageable);
    }

    public Page<Song> getSongs(Pageable pageable, boolean onlyReviewed) {
        if (onlyReviewed) {
            return songRepository.findByReviewCountGreaterThan(0, pageable);
        }
        return songRepository.findAll(pageable);
    }

    public Page<Song> searchByTitle(String title, Pageable pageable) {
        return songRepository.findByTitleContainingIgnoreCase(title, pageable);
    }

    public Page<Song> searchByArtist(String artist, Pageable pageable) {
        return songRepository.findByArtistContainingIgnoreCase(artist, pageable);
    }

    public Page<Song> searchByGenre(String genre, Pageable pageable) {
        return songRepository.findByGenreIgnoreCase(genre, pageable);
    }

    @Transactional
    public void toggleSongLike(Long songId, User user) {
        Song song = songRepository.findByIdForUpdate(songId)
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND, "해당 노래가 없습니다"));

        Optional<SongLike> existingLike = songLikeRepository
                .findBySongAndUser(song, user);

        if (existingLike.isPresent()) {
            songLikeRepository.delete(existingLike.get());
            song.setLikeCount(Math.max(0, song.getLikeCount() - 1));
        } else {
            songLikeRepository.save(new SongLike(user, song));
            song.setLikeCount(song.getLikeCount() + 1);
        }
    }

    @Transactional
    public void toggleFavorite(Long songId, User user) {
        Song song = songRepository.findByIdForUpdate(songId)
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND, "해당 노래가 없습니다"));
        Optional<Favorite> existingFav = favoriteRepository
                .findBySongAndUser(song, user);

        if (existingFav.isPresent()) {
            favoriteRepository.delete(existingFav.get());
        } else {
            favoriteRepository.save(new Favorite(user, song));
        }
    }

    public SongStatusResponseDto getSongStatus(Long songId,
            User user) {
        Song song = getSongById(songId);
        boolean liked = songLikeRepository.existsBySongAndUser(song, user);
        boolean favorited = favoriteRepository.existsBySongAndUser(song, user);
        boolean reviewed = reviewRepository.existsBySongIdAndUserIdAndDeletedAtIsNull(songId, user.getId());
        return new SongStatusResponseDto(liked, favorited, reviewed);
    }

    // 리뷰 통계를 바꾸는 쓰기는 곡 행을 먼저 잠근 뒤 시작한다. 리뷰 INSERT가 곡 행에 거는 FK 락과 엇갈려 교착하는 것을 막는다.
    @Transactional
    public Song lockSong(Long songId) {
        return songRepository.findByIdForUpdate(songId)
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND, "해당 노래가 없습니다"));
    }

    @Transactional
    public void updateSongStats(Long songId) {
        Song song = lockSong(songId);
        ReviewStats stats = reviewRepository.findStatsBySongId(songId);
        double average = stats.averageRating() != null ? stats.averageRating() : 0.0;

        // 평균 평점은 소수점 첫째 자리까지만 저장한다.
        song.setReviewCount(stats.reviewCount().intValue());
        song.setAverageRating(Math.round(average * 10.0) / 10.0);
    }
}
