package io.github.haengguk.wavespace.services;

import io.github.haengguk.wavespace.exceptions.BusinessException;
import io.github.haengguk.wavespace.exceptions.ErrorCode;
import io.github.haengguk.wavespace.models.ReviewTargetType;
import io.github.haengguk.wavespace.models.Song;
import io.github.haengguk.wavespace.repositories.AlbumRepository;
import io.github.haengguk.wavespace.repositories.ListenLaterRepository;
import io.github.haengguk.wavespace.repositories.SongRepository;
import io.github.haengguk.wavespace.repositories.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.transaction.TransactionStatus;
import org.springframework.transaction.support.TransactionTemplate;

import java.util.Optional;
import java.util.function.Consumer;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.Mockito.doAnswer;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ListenLaterServiceTests {

    @Mock
    private ListenLaterRepository listenLaterRepository;
    @Mock
    private UserRepository userRepository;
    @Mock
    private SongRepository songRepository;
    @Mock
    private AlbumRepository albumRepository;
    @Mock
    private SongService songService;
    @Mock
    private AlbumService albumService;
    @Mock
    private TransactionTemplate transactionTemplate;

    private ListenLaterService service;
    private Song song;

    @BeforeEach
    void setUp() {
        service = new ListenLaterService(listenLaterRepository, userRepository, songRepository, albumRepository,
                songService, albumService, transactionTemplate);
        song = new Song();
        song.setId(10L);
    }

    // 트랜잭션 템플릿은 콜백을 그대로 실행하도록 대체
    @SuppressWarnings("unchecked")
    private void runCallbacksInline() {
        doAnswer(invocation -> {
            ((Consumer<TransactionStatus>) invocation.getArgument(0)).accept(null);
            return null;
        }).when(transactionTemplate).executeWithoutResult(any());
    }

    @Test
    void 한도에_도달하면_새_항목은_400이다() {
        runCallbacksInline();
        when(songService.findOrCreate(1234L)).thenReturn(song);
        when(listenLaterRepository.existsBySongIdAndUserId(10L, 1L)).thenReturn(false);
        when(listenLaterRepository.countByUserId(1L)).thenReturn((long) ListenLaterService.MAX_ITEMS);

        assertThatThrownBy(() -> service.add(1L, ReviewTargetType.SONG, 1234L))
                .isInstanceOfSatisfying(BusinessException.class,
                        e -> assertThat(e.getErrorCode()).isEqualTo(ErrorCode.BAD_REQUEST));

        verify(listenLaterRepository, never()).insertSongIfAbsent(anyLong(), anyLong(), any());
    }

    @Test
    void 이미_담긴_항목은_한도에_걸려도_그대로_성공한다() {
        runCallbacksInline();
        when(songService.findOrCreate(1234L)).thenReturn(song);
        when(listenLaterRepository.existsBySongIdAndUserId(10L, 1L)).thenReturn(true);

        service.add(1L, ReviewTargetType.SONG, 1234L);

        verify(listenLaterRepository, never()).countByUserId(anyLong());
        verify(listenLaterRepository, never()).insertSongIfAbsent(anyLong(), anyLong(), any());
    }

    @Test
    void 곡_번호가_올바르지_않으면_외부_조회_없이_400이다() {
        assertThatThrownBy(() -> service.add(1L, ReviewTargetType.SONG, 0L))
                .isInstanceOf(BusinessException.class);

        verifyNoInteractions(songService, albumService, transactionTemplate);
    }

    @Test
    void 저장되지_않은_곡을_빼도_성공하고_삭제하지_않는다() {
        when(songRepository.findByItunesTrackId(1234L)).thenReturn(Optional.empty());

        service.remove(1L, ReviewTargetType.SONG, 1234L);

        verify(listenLaterRepository, never()).deleteByUserIdAndSongId(anyLong(), anyLong());
        verifyNoInteractions(songService);
    }

    @Test
    void 담긴_곡을_빼면_사용자와_곡으로_삭제한다() {
        when(songRepository.findByItunesTrackId(1234L)).thenReturn(Optional.of(song));

        service.remove(1L, ReviewTargetType.SONG, 1234L);

        verify(listenLaterRepository).deleteByUserIdAndSongId(1L, 10L);
    }
}
