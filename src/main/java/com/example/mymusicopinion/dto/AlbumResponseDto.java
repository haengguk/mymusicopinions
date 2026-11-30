package com.example.mymusicopinion.dto;

import com.example.mymusicopinion.models.Album;
import com.example.mymusicopinion.models.CatalogStatus;

import java.util.List;

// 앨범 행이 아직 없으면 albumId는 null이고 통계는 0
public record AlbumResponseDto(
        Long albumId,
        Long itunesCollectionId,
        String title,
        String artist,
        Long itunesArtistId,
        String imageUrl,
        String genre,
        Integer releaseYear,
        Integer trackCount,
        String storeUrl,
        CatalogStatus catalogStatus,
        int reviewCount,
        double averageRating,
        List<AlbumTrackResponseDto> tracks) {

    public static AlbumResponseDto of(Album album, List<AlbumTrackResponseDto> tracks) {
        return new AlbumResponseDto(album.getId(), album.getItunesCollectionId(), album.getTitle(),
                album.getArtist(), album.getItunesArtistId(), album.visibleImageUrl(), album.getGenre(),
                album.getReleaseYear(), album.getTrackCount(), album.visibleStoreUrl(), album.getCatalogStatus(),
                album.getReviewCount(), album.getAverageRating(), tracks);
    }
}
