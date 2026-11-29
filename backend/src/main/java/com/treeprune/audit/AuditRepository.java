package com.treeprune.audit;

import java.util.Collection;
import java.util.List;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

public interface AuditRepository extends JpaRepository<AuditEvent, UUID> {
    List<AuditEvent> findByEntityIdInOrderByCreatedAtAsc(Collection<UUID> entityIds);
}
