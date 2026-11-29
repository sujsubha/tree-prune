package com.treeprune.plan;

import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "proposed_cut")
public class ProposedCut {
    @Id
    public UUID id;
    @Column(name = "plan_id")
    public UUID planId;
    @Column(name = "image_id")
    public UUID imageId;
    @Column(name = "branch_id")
    public UUID branchId;
    public String label;
    @Enumerated(EnumType.STRING)
    public PruningCategory category;
    /** Normalised image coordinates of the proposed cut point. */
    public double x;
    public double y;
    public String reason;
    public String notes;
    @Enumerated(EnumType.STRING)
    public Source source;
    @Column(name = "ai_confidence")
    public Double aiConfidence;
    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "safety_flags")
    public List<SafetyFlag> safetyFlags = new ArrayList<>();
    @Column(name = "requires_professional")
    public boolean requiresProfessional;
    @Column(name = "clearance_reason")
    public String clearanceReason;
    @Column(name = "desired_clearance_ft")
    public Double desiredClearanceFt;
    @Enumerated(EnumType.STRING)
    @Column(name = "review_status")
    public ReviewStatus reviewStatus;
    @Column(name = "reviewed_by")
    public String reviewedBy;
    @Column(name = "reviewed_at")
    public OffsetDateTime reviewedAt;
    @Column(name = "review_note")
    public String reviewNote;
    @Column(name = "created_by")
    public String createdBy;
    @Column(name = "created_at")
    public OffsetDateTime createdAt;
    @Column(name = "updated_at")
    public OffsetDateTime updatedAt;
}
