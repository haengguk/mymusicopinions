package io.github.haengguk.wavespace.dto;

import io.github.haengguk.wavespace.models.ArtistImageStatus;

// 아티스트 페이지 머리말에 쓰는 정보. 사진·배경이 없거나 쓸 수 없으면 image·banner는 null
// imageStatus가 PENDING이면 지금 수집 중이라 화면이 잠시 뒤 한 번 더 조회. 그 밖에는 사진 유무로 FOUND·NONE
public record ArtistProfileResponseDto(Long itunesArtistId, String name, ArtistImageStatus imageStatus,
        ArtistImageDto image, ArtistBannerDto banner) {

    public static ArtistProfileResponseDto of(Long itunesArtistId, String name, ArtistImageDto image,
            ArtistBannerDto banner, boolean collecting) {
        ArtistImageStatus status = collecting ? ArtistImageStatus.PENDING
                : image != null ? ArtistImageStatus.FOUND : ArtistImageStatus.NONE;
        return new ArtistProfileResponseDto(itunesArtistId, name, status, image, banner);
    }

    public static ArtistProfileResponseDto withoutImage(Long itunesArtistId, String name) {
        return new ArtistProfileResponseDto(itunesArtistId, name, ArtistImageStatus.NONE, null, null);
    }
}
