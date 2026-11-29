package com.treeprune.tree;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/**
 * Species are data, not code. Species-specific assessment rules live in their own
 * module (see docs/02-architecture.md "species modules"); only Live Oak is enabled.
 */
@Entity
@Table(name = "species")
public class Species {
    @Id
    public String code;
    @Column(name = "common_name")
    public String commonName;
    @Column(name = "scientific_name")
    public String scientificName;
    public boolean enabled;
}
