package com.example.mymusicopinion.dto;

import com.example.mymusicopinion.models.ReportStatus;

import java.time.LocalDateTime;

// authorSuspendedUntil은 이번 처리에서 정지했을 때만 채움
public record AdminReportActionResponseDto(int handledReports, ReportStatus status, LocalDateTime authorSuspendedUntil) {
}
