package io.github.haengguk.wavespace.dto;

import io.github.haengguk.wavespace.models.Artist;

// 아티스트 페이지 머리말에 쓰는 정보. 사진이 없거나 쓸 수 없으면 image는 null이다.
public record ArtistProfileResponseDto(Long itunesArtistId, String name, Image image) {

    // 공용 파일 이름과 크레딧. 주소는 화면이 파일 이름으로 만든다.
    public record Image(String fileName, String author, String license, String licenseUrl) {
    }

    public static ArtistProfileResponseDto from(Artist artist) {
        Image image = artist.getImageFile() == null ? null : new Image(
                artist.getImageFile(), artist.getImageAuthor(), artist.getImageLicense(), artist.getImageLicenseUrl());
        return new ArtistProfileResponseDto(artist.getItunesArtistId(), artist.getName(), image);
    }

    public static ArtistProfileResponseDto withoutImage(Long itunesArtistId, String name) {
        return new ArtistProfileResponseDto(itunesArtistId, name, null);
    }
}
