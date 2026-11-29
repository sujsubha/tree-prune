package com.treeprune.plan;

import java.time.OffsetDateTime;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "pruning_plan")
public class PruningPlan {
    @Id
    public UUID id;
    @Column(name = "tree_id")
    public UUID treeId;
    public int version;
    @Enumerated(EnumType.STRING)
    public PlanStatus status;
    public String title;
    public String notes;
    @Column(name = "created_at")
    public OffsetDateTime createdAt;
    @Column(name = "approved_by")
    public String approvedBy;
    @Column(name = "approved_at")
    public OffsetDateTime approvedAt;
}
