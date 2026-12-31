package com.letsagri.admin;

import com.letsagri.shared.CorrelationIdFilter;
import org.slf4j.MDC;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class AdminAuditService {

    private final AdminAuditEventRepository repository;

    public AdminAuditService(AdminAuditEventRepository repository) {
        this.repository = repository;
    }

    @Transactional
    public void record(String actor, String action, String entityType, String entityId, String summary) {
        repository.save(new AdminAuditEvent(
            actor,
            action,
            entityType,
            entityId,
            summary,
            MDC.get(CorrelationIdFilter.MDC_KEY)
        ));
    }

    @Transactional(readOnly = true)
    public List<AdminAuditEvent> recent() {
        return repository.findTop100ByOrderByCreatedAtDesc();
    }
}
