package com.example.mymusicopinion.dto;

import java.time.LocalDateTime;

public record SuspensionResponseDto(Long userId, LocalDateTime suspendedUntil, String reason) {
}
