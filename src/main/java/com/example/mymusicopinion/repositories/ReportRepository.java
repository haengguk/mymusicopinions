package com.example.mymusicopinion.repositories;

import com.example.mymusicopinion.models.Report;
import com.example.mymusicopinion.models.ReportTargetType;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ReportRepository extends JpaRepository<Report, Long> {

    boolean existsByReporterIdAndTargetTypeAndTargetId(Long reporterId, ReportTargetType targetType, Long targetId);
}
