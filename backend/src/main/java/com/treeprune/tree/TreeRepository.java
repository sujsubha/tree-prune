package com.treeprune.tree;

import java.util.List;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

public interface TreeRepository extends JpaRepository<Tree, UUID> {
    List<Tree> findAllByOrderByUpdatedAtDesc();

    List<Tree> findBySiteIdOrderByUpdatedAtDesc(UUID siteId);
}
