package com.treeprune.guidance;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

import org.junit.jupiter.api.Test;

import com.treeprune.plan.PruningCategory;
import com.treeprune.plan.ProposedCut;
import com.treeprune.plan.ReviewStatus;
import com.treeprune.plan.SafetyFlag;

class GuidanceTest {

    @Test
    void oakWiltSeasonIsFebruaryThroughJune() {
        assertThat(LiveOakGuidance.inHighRiskSeason(LocalDate.of(2027, 1, 31))).isFalse();
        assertThat(LiveOakGuidance.inHighRiskSeason(LocalDate.of(2027, 2, 1))).isTrue();
        assertThat(LiveOakGuidance.inHighRiskSeason(LocalDate.of(2027, 6, 30))).isTrue();
        assertThat(LiveOakGuidance.inHighRiskSeason(LocalDate.of(2027, 7, 1))).isFalse();
    }

    @Test
    void seasonWarningOnlyInSeasonButPaintAdviceAlways() {
        LiveOakGuidance g = new LiveOakGuidance();
        assertThat(codes(g.warnings(LocalDate.of(2027, 4, 10), List.of()))).contains("OAK_WILT_SEASON", "OAK_WILT_PAINT_WOUNDS");
        assertThat(codes(g.warnings(LocalDate.of(2027, 11, 10), List.of()))).containsExactly("OAK_WILT_PAINT_WOUNDS");
    }

    @Test
    void professionalWarningIgnoresRejectedCuts() {
        ProposedCut flagged = cut(ReviewStatus.PROPOSED, SafetyFlag.POWER_LINES);
        assertThat(codes(GeneralGuidance.warnings(List.of(flagged)))).contains("PROFESSIONAL_REQUIRED", "POWER_LINES", "UNREVIEWED_CUTS");

        ProposedCut rejected = cut(ReviewStatus.REJECTED, SafetyFlag.POWER_LINES);
        assertThat(codes(GeneralGuidance.warnings(List.of(rejected)))).containsExactly("PHOTO_BASED_ONLY");
    }

    private static ProposedCut cut(ReviewStatus status, SafetyFlag flag) {
        ProposedCut c = new ProposedCut();
        c.id = UUID.randomUUID();
        c.category = PruningCategory.OTHER;
        c.reviewStatus = status;
        c.safetyFlags = new java.util.ArrayList<>(List.of(flag));
        c.requiresProfessional = true;
        return c;
    }

    private static List<String> codes(List<PlanWarning> w) {
        return w.stream().map(PlanWarning::code).toList();
    }
}
