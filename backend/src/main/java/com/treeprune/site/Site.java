package com.treeprune.site;

import java.time.OffsetDateTime;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "site")
public class Site {
    @Id
    public UUID id;
    public String name;
    public String address;
    public String notes;
    @Column(name = "created_at")
    public OffsetDateTime createdAt;
}
