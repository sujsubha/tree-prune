package com.treeprune.tree;

import java.time.OffsetDateTime;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "tree")
public class Tree {
    public enum Condition { GOOD, FAIR, POOR, UNKNOWN }

    @Id
    public UUID id;
    /** Human-facing Tree ID (tag number or inventory id). */
    public String tag;
    @Column(name = "species_code")
    public String speciesCode;
    @Column(name = "site_id")
    public UUID siteId;
    @Column(name = "location_text")
    public String locationText;
    public Double latitude;
    public Double longitude;
    @jakarta.persistence.Enumerated(jakarta.persistence.EnumType.STRING)
    public Condition condition;
    public String inspector;
    @Column(name = "assessed_at")
    public OffsetDateTime assessedAt;
    public String notes;
    @Column(name = "created_at")
    public OffsetDateTime createdAt;
    @Column(name = "updated_at")
    public OffsetDateTime updatedAt;
}
