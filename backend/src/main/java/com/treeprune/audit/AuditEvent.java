package com.treeprune.audit;

import java.time.OffsetDateTime;
import java.util.Map;
import java.util.UUID;

import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "audit_event")
public class AuditEvent {
    @Id
    public UUID id;
    @Column(name = "entity_type")
    public String entityType;
    @Column(name = "entity_id")
    public UUID entityId;
    public String action;
    public String actor;
    @JdbcTypeCode(SqlTypes.JSON)
    public Map<String, Object> detail;
    @Column(name = "created_at")
    public OffsetDateTime createdAt;
}
