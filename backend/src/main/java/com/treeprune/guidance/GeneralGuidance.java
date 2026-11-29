package com.treeprune.guidance;

import java.util.ArrayList;
import java.util.List;

import com.treeprune.plan.ProposedCut;
import com.treeprune.plan.ReviewStatus;

/** Species-independent warnings that apply to every plan. */
public final class GeneralGuidance {
    private GeneralGuidance() {}

    public static List<PlanWarning> warnings(List<ProposedCut> allCuts) {
        List<PlanWarning> out = new ArrayList<>();
        // Rejected cuts will not be carried out, so they do not trigger safety warnings.
        List<ProposedCut> cuts = allCuts.stream().filter(c -> c.reviewStatus != ReviewStatus.REJECTED).toList();
        out.add(new PlanWarning("PHOTO_BASED_ONLY", "INFO",
                "This plan is based on photographs. Photos cannot show everything about a tree's health or structure; "
                        + "an in-person assessment by a qualified arborist is needed before significant work.",
                "TreePrune product policy"));

        long pro = cuts.stream().filter(c -> c.requiresProfessional).count();
        if (pro > 0) {
            out.add(new PlanWarning("PROFESSIONAL_REQUIRED", "STOP",
                    pro + " proposed cut(s) are flagged for professional work (power lines, large limbs, overhead work, "
                            + "nearby structures or uncertain defects). Do not attempt these yourself.",
                    "TreePrune product policy"));
        }
        if (cuts.stream().anyMatch(c -> c.safetyFlags.contains(com.treeprune.plan.SafetyFlag.POWER_LINES))) {
            out.add(new PlanWarning("POWER_LINES", "STOP",
                    "Work near overhead power lines must only be done by qualified line-clearance professionals. "
                            + "Contact your electric utility.",
                    "OSHA 29 CFR 1910.269 / ANSI Z133 (summary; verify locally)"));
        }
        long unreviewed = cuts.stream().filter(c -> c.reviewStatus == ReviewStatus.PROPOSED).count();
        if (unreviewed > 0) {
            out.add(new PlanWarning("UNREVIEWED_CUTS", "CAUTION",
                    unreviewed + " cut(s) have not been reviewed. A plan can only be approved once every cut is approved or rejected.",
                    "TreePrune workflow"));
        }
        long total = cuts.size();
        long approved = cuts.stream().filter(c -> c.reviewStatus == ReviewStatus.APPROVED).count();
        if (total >= 15) {
            out.add(new PlanWarning("MANY_CUTS", "CAUTION",
                    "This plan has " + total + " cuts (" + approved + " approved). Check the plan does not remove an "
                            + "excessive share of live canopy in one season; avoid indiscriminate canopy reduction.",
                    "ANSI A300 principle (summary; arborist to confirm limits)"));
        }
        return out;
    }
}
