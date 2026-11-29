package com.treeprune.audit;

import java.time.OffsetDateTime;
import java.util.Map;
import java.util.UUID;

import org.springframework.stereotype.Service;

/** Append-only audit trail. Rows are never updated or deleted by the application. */
@Service
public class AuditService {
    private final AuditRepository repo;

    public AuditService(AuditRepository repo) {
        this.repo = repo;
    }

    public void record(String entityType, UUID entityId, String action, String actor, Map<String, Object> detail) {
        AuditEvent e = new AuditEvent();
        e.id = UUID.randomUUID();
        e.entityType = entityType;
        e.entityId = entityId;
        e.action = action;
        e.actor = actor;
        e.detail = detail;
        e.createdAt = OffsetDateTime.now();
        repo.save(e);
    }
}
