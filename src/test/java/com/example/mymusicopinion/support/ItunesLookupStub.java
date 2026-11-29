package com.example.mymusicopinion.support;

import com.example.mymusicopinion.dto.ItunesResponseDto.ItunesResultDto;
import com.example.mymusicopinion.services.MusicSearchService;

import java.util.Optional;

import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.Mockito.when;

public final class ItunesLookupStub {

    private ItunesLookupStub() {
    }

    // 어떤 곡 ID로 조회해도 해당 ID를 가진 곡을 돌려주는 가짜 iTunes 조회.
    public static void stubAnyTrack(MusicSearchService musicSearchService) {
        when(musicSearchService.lookupTrack(anyLong())).thenAnswer(invocation -> {
            Long trackId = invocation.getArgument(0);
            ItunesResultDto result = new ItunesResultDto();
            result.setTrackId(trackId);
            result.setTrackName("Test Song " + trackId);
            result.setArtistName("Test Artist");
            result.setCollectionName("Test Album");
            result.setPrimaryGenreName("Pop");
            result.setReleaseDate("2020-05-01T07:00:00Z");
            result.setTrackTimeMillis(215_000L);
            return Optional.of(result);
        });
    }
}
