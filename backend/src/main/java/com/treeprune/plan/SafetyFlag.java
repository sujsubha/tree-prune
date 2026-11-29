package com.treeprune.plan;

/**
 * Conditions that mean the cut should be assessed and done by a qualified professional.
 * Any flag sets ProposedCut.requiresProfessional. Thresholds (e.g. "large limb") are
 * product assumptions pending arborist review; see docs/06-assumptions-and-questions.md.
 */
public enum SafetyFlag {
    POWER_LINES,             // within reach of overhead utility lines: utility/line-clearance work only
    LARGE_LIMB,              // roughly over 4 in / 10 cm diameter (assumed threshold)
    OVERHEAD_WORK,           // cut is above head height / needs ladder, climbing or lift
    NEAR_STRUCTURE,          // limb could fall on a roof, vehicle, fence or people
    STRUCTURAL_DEFECT_UNCERTAIN // cracks, decay, cavities or anything the user is unsure about
}
