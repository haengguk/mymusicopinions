package io.github.haengguk.wavespace.repositories;

import io.github.haengguk.wavespace.models.AdminAuditLog;
import org.springframework.data.jpa.repository.JpaRepository;

public interface AdminAuditLogRepository extends JpaRepository<AdminAuditLog, Long> {
}
