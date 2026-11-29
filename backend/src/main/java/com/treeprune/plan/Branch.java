package com.treeprune.plan;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import com.treeprune.common.Point;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "branch")
public class Branch {
    @Id
    public UUID id;
    @Column(name = "tree_id")
    public UUID treeId;
    @Column(name = "image_id")
    public UUID imageId;
    public String label;
    @Enumerated(EnumType.STRING)
    public PruningCategory category;
    @JdbcTypeCode(SqlTypes.JSON)
    public List<Point> path;
    @Enumerated(EnumType.STRING)
    public Source source;
    @Column(name = "ai_confidence")
    public Double aiConfidence;
    public String notes;
    @Column(name = "created_by")
    public String createdBy;
    @Column(name = "created_at")
    public OffsetDateTime createdAt;
}
