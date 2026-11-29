package com.treeprune.tree;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

public interface SpeciesRepository extends JpaRepository<Species, String> {
    List<Species> findByEnabledTrue();
}
