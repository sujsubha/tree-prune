package com.treeprune.plan;

import java.util.List;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

public interface CutRepository extends JpaRepository<ProposedCut, UUID> {
    List<ProposedCut> findByPlanIdOrderByCreatedAtAsc(UUID planId);

    boolean existsByImageId(UUID imageId);

    List<ProposedCut> findByBranchId(UUID branchId);
}
