package com.treeprune.guidance;

import java.time.LocalDate;
import java.time.Month;
import java.util.ArrayList;
import java.util.List;

import org.springframework.stereotype.Component;

import com.treeprune.plan.ProposedCut;

/**
 * Live Oak (Texas) rules. Content is a summary of Texas A&M Forest Service oak-wilt
 * guidance and MUST be reviewed by a certified arborist before pilot use
 * (docs/07-safety-and-standards.md). Rules here only warn; they never approve or block cuts.
 */
@Component
public class LiveOakGuidance implements SpeciesGuidance {
    private static final String SOURCE = "Texas A&M Forest Service oak wilt guidance (texasoakwilt.org) — summary, pending arborist review";

    @Override
    public String speciesCode() {
        return "LIVE_OAK";
    }

    @Override
    public List<PlanWarning> warnings(LocalDate today, List<ProposedCut> cuts) {
        List<PlanWarning> out = new ArrayList<>();
        if (inHighRiskSeason(today)) {
            out.add(new PlanWarning("OAK_WILT_SEASON", "STOP",
                    "Today is within the higher-risk oak wilt period (February 1 to June 30) when Texas guidance advises "
                            + "avoiding pruning or wounding oaks unless unavoidable (e.g. hazard removal). Consider scheduling "
                            + "non-urgent work for the cooler months.",
                    SOURCE));
        }
        out.add(new PlanWarning("OAK_WILT_PAINT_WOUNDS", "INFO",
                "Texas oak wilt guidance recommends painting every fresh oak wound (pruning cuts and other damage) "
                        + "immediately with wound or latex paint, in any season, and cleaning tools between trees.",
                SOURCE));
        return out;
    }

    /** Feb 1 – Jun 30 inclusive. */
    static boolean inHighRiskSeason(LocalDate d) {
        Month m = d.getMonth();
        return m.compareTo(Month.FEBRUARY) >= 0 && m.compareTo(Month.JUNE) <= 0;
    }
}
