package com.treeprune.guidance;

import java.time.LocalDate;
import java.util.List;

import com.treeprune.plan.ProposedCut;

/**
 * Species-specific rules plug in here. The general framework (trees, photos, plans,
 * cuts) knows nothing about any species; each species module supplies its own warnings.
 * Adding a species = add a row to `species` + one implementation of this interface.
 */
public interface SpeciesGuidance {
    String speciesCode();

    List<PlanWarning> warnings(LocalDate today, List<ProposedCut> cuts);
}
