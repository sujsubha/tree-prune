package com.treeprune.image;

import java.time.OffsetDateTime;
import java.util.UUID;

import com.fasterxml.jackson.annotation.JsonIgnore;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "tree_image")
public class TreeImage {
    public static final java.util.Set<String> PHASES = java.util.Set.of("BEFORE", "DURING", "AFTER");
    public static final java.util.Set<String> VIEW_TYPES =
            java.util.Set.of("FULL_TREE", "TRUNK", "SCAFFOLD", "LOWER_CANOPY", "BRANCH_DETAIL", "OTHER");

    @Id
    public UUID id;
    @Column(name = "tree_id")
    public UUID treeId;
    public String phase;
    @Column(name = "view_type")
    public String viewType;
    public String caption;
    @Column(name = "original_name")
    public String originalName;
    @Column(name = "content_type")
    public String contentType;
    @Column(name = "size_bytes")
    public long sizeBytes;
    @Column(name = "width_px")
    public Integer widthPx;
    @Column(name = "height_px")
    public Integer heightPx;
    @JsonIgnore
    @Column(name = "storage_key")
    public String storageKey;
    public String sha256;
    @Column(name = "uploaded_by")
    public String uploadedBy;
    @Column(name = "uploaded_at")
    public OffsetDateTime uploadedAt;

    /** Relative URL the frontend can use in an img tag. */
    public String getContentUrl() {
        return "/api/images/" + id + "/content";
    }
}
