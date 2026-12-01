package io.github.haengguk.wavespace.dto;

import io.github.haengguk.wavespace.models.ListenLater;

import java.time.LocalDateTime;

public record ListenLaterItemResponseDto(MusicTargetResponseDto target, LocalDateTime addedAt) {

    public static ListenLaterItemResponseDto from(ListenLater item) {
        MusicTargetResponseDto target = item.getAlbum() != null
                ? MusicTargetResponseDto.of(item.getAlbum())
                : MusicTargetResponseDto.of(item.getSong());
        return new ListenLaterItemResponseDto(target, item.getCreatedAt());
    }
}
