package com.treeprune.image;

import java.util.List;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

public interface ImageRepository extends JpaRepository<TreeImage, UUID> {
    List<TreeImage> findByTreeIdOrderByUploadedAtAsc(UUID treeId);

    List<TreeImage> findByTreeIdAndPhaseOrderByUploadedAtAsc(UUID treeId, String phase);

    long countByTreeIdAndPhase(UUID treeId, String phase);
}
