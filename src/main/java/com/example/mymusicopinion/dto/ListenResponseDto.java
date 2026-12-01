package com.example.mymusicopinion.dto;

import com.example.mymusicopinion.models.Listen;

import java.time.LocalDate;

public record ListenResponseDto(Long id, LocalDate listenedOn, boolean relisten, MusicTargetResponseDto target) {

    public static ListenResponseDto from(Listen listen) {
        return new ListenResponseDto(listen.getId(), listen.getListenedOn(), listen.isRelisten(), targetOf(listen));
    }

    static MusicTargetResponseDto targetOf(Listen listen) {
        return listen.getAlbum() != null
                ? MusicTargetResponseDto.of(listen.getAlbum())
                : MusicTargetResponseDto.of(listen.getSong());
    }
}
