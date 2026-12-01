package com.example.mymusicopinion.dto;

import com.example.mymusicopinion.models.User;

import java.util.List;

public record AuthUserDto(Long id, String username, boolean onboardingCompleted, String email,
        boolean emailVerified, boolean hasPassword, List<String> linkedProviders) {

    public static AuthUserDto from(User user, List<String> linkedProviders) {
        return new AuthUserDto(user.getId(), user.getUsername(), user.isOnboardingCompleted(), user.getEmail(),
                user.isEmailVerified(), user.hasPassword(), linkedProviders);
    }
}
