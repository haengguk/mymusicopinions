package com.example.mymusicopinion.dto;

import java.util.List;

public record AdminReportPageResponseDto(
        List<AdminReportGroupResponseDto> items,
        int page,
        int size,
        long totalElements,
        int totalPages) {
}
