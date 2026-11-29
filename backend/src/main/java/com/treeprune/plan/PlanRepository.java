package com.treeprune.plan;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

public interface PlanRepository extends JpaRepository<PruningPlan, UUID> {
    List<PruningPlan> findByTreeIdOrderByVersionDesc(UUID treeId);

    Optional<PruningPlan> findFirstByTreeIdOrderByVersionDesc(UUID treeId);

    List<PruningPlan> findByTreeIdAndStatus(UUID treeId, PlanStatus status);
}
