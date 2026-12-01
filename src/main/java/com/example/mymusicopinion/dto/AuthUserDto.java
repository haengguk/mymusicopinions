package com.example.mymusicopinion.dto;

import com.example.mymusicopinion.models.User;

public record AuthUserDto(Long id, String username, boolean onboardingCompleted, String email,
        boolean emailVerified) {

    public static AuthUserDto from(User user) {
        return new AuthUserDto(user.getId(), user.getUsername(), user.isOnboardingCompleted(), user.getEmail(),
                user.isEmailVerified());
    }
}
