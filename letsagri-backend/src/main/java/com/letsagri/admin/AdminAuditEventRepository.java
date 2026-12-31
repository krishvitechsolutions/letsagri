package com.letsagri.admin;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.UUID;

public interface AdminAuditEventRepository extends JpaRepository<AdminAuditEvent, UUID> {
    List<AdminAuditEvent> findTop100ByOrderByCreatedAtDesc();
}
