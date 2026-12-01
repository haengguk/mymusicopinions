package com.example.mymusicopinion.dto;

import com.example.mymusicopinion.models.User;

public record AuthUserDto(Long id, String username, boolean onboardingCompleted) {

    public static AuthUserDto from(User user) {
        return new AuthUserDto(user.getId(), user.getUsername(), user.isOnboardingCompleted());
    }
}
