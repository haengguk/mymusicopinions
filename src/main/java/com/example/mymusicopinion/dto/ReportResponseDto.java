package com.example.mymusicopinion.dto;

import com.example.mymusicopinion.models.Report;
import com.example.mymusicopinion.models.ReportReason;
import com.example.mymusicopinion.models.ReportStatus;
import com.example.mymusicopinion.models.ReportTargetType;

import java.time.LocalDateTime;

public record ReportResponseDto(
        Long id,
        ReportTargetType targetType,
        Long targetId,
        ReportReason reason,
        ReportStatus status,
        LocalDateTime createdAt) {

    public static ReportResponseDto from(Report report) {
        return new ReportResponseDto(report.getId(), report.getTargetType(), report.getTargetId(),
                report.getReason(), report.getStatus(), report.getCreatedAt());
    }
}
