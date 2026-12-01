package io.github.haengguk.wavespace.services;

import io.github.haengguk.wavespace.dto.ListenLaterItemResponseDto;
import io.github.haengguk.wavespace.exceptions.BusinessException;
import io.github.haengguk.wavespace.exceptions.ErrorCode;
import io.github.haengguk.wavespace.models.ReviewTargetType;
import io.github.haengguk.wavespace.repositories.AlbumRepository;
import io.github.haengguk.wavespace.repositories.ListenLaterRepository;
import io.github.haengguk.wavespace.repositories.SongRepository;
import io.github.haengguk.wavespace.repositories.UserRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;

import java.time.LocalDateTime;

// 나중에 듣기(이전 보관함). 담기와 빼기 모두 멱등
@Service
@Transactional(readOnly = true)
public class ListenLaterService {

    public static final int MAX_ITEMS = 1000;
    private static final int MAX_PAGE_SIZE = 50;

    private final ListenLaterRepository listenLaterRepository;
    private final UserRepository userRepository;
    private final SongRepository songRepository;
    private final AlbumRepository albumRepository;
    private final SongService songService;
    private final AlbumService albumService;
    private final TransactionTemplate transactionTemplate;

    public ListenLaterService(ListenLaterRepository listenLaterRepository, UserRepository userRepository,
            SongRepository songRepository, AlbumRepository albumRepository, SongService songService,
            AlbumService albumService, TransactionTemplate transactionTemplate) {
        this.listenLaterRepository = listenLaterRepository;
        this.userRepository = userRepository;
        this.songRepository = songRepository;
        this.albumRepository = albumRepository;
        this.songService = songService;
        this.albumService = albumService;
        this.transactionTemplate = transactionTemplate;
    }

    // 저장 안 된 곡·앨범도 담을 수 있도록 조회·생성(외부 호출 포함)은 트랜잭션 밖에서 끝내고 저장만 트랜잭션으로 묶음
    @Transactional(propagation = Propagation.NOT_SUPPORTED)
    public void add(Long userId, ReviewTargetType type, Long itunesId) {
        validateItunesId(itunesId);
        Long targetId = type == ReviewTargetType.ALBUM
                ? albumService.findOrCreate(itunesId).getId()
                : songService.findOrCreate(itunesId).getId();
        transactionTemplate.executeWithoutResult(status -> insert(userId, type, targetId));
    }

    // 이미 담겨 있으면 한도에 걸려도 그대로 성공. 동시 요청은 유니크 충돌 무시로 처리하고, 한도는 동시 요청에서 몇 개 넘을 수 있음
    private void insert(Long userId, ReviewTargetType type, Long targetId) {
        boolean exists = type == ReviewTargetType.ALBUM
                ? listenLaterRepository.existsByAlbumIdAndUserId(targetId, userId)
                : listenLaterRepository.existsBySongIdAndUserId(targetId, userId);
        if (exists) {
            return;
        }
        if (listenLaterRepository.countByUserId(userId) >= MAX_ITEMS) {
            throw new BusinessException(ErrorCode.BAD_REQUEST,
                    "나중에 듣기는 최대 " + MAX_ITEMS + "개까지 담을 수 있습니다.");
        }
        LocalDateTime now = LocalDateTime.now();
        if (type == ReviewTargetType.ALBUM) {
            listenLaterRepository.insertAlbumIfAbsent(userId, targetId, now);
        } else {
            listenLaterRepository.insertSongIfAbsent(userId, targetId, now);
        }
    }

    // 저장되지 않은 곡·앨범은 담긴 적이 없으므로 외부 조회 없이 그대로 성공
    @Transactional
    public void remove(Long userId, ReviewTargetType type, Long itunesId) {
        validateItunesId(itunesId);
        if (type == ReviewTargetType.ALBUM) {
            albumRepository.findByItunesCollectionId(itunesId)
                    .ifPresent(album -> listenLaterRepository.deleteByUserIdAndAlbumId(userId, album.getId()));
        } else {
            songRepository.findByItunesTrackId(itunesId)
                    .ifPresent(song -> listenLaterRepository.deleteByUserIdAndSongId(userId, song.getId()));
        }
    }

    public Page<ListenLaterItemResponseDto> getListenLater(Long userId, int page, int size) {
        userRepository.findById(userId)
                .filter(user -> !user.isWithdrawn())
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND, "사용자를 찾을 수 없습니다."));
        return listenLaterRepository
                .findPageByUserId(userId, PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), MAX_PAGE_SIZE)))
                .map(ListenLaterItemResponseDto::from);
    }

    private void validateItunesId(Long itunesId) {
        if (itunesId == null || itunesId <= 0) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "곡 또는 앨범 번호가 올바르지 않습니다.");
        }
    }
}
