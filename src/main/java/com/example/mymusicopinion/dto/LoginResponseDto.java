package com.example.mymusicopinion.dto;

public record LoginResponseDto(String accessToken, String tokenType, long expiresIn) {

    public static final String BEARER = "Bearer";

    public static LoginResponseDto bearer(String accessToken, long expiresInSeconds) {
        return new LoginResponseDto(accessToken, BEARER, expiresInSeconds);
    }
}
