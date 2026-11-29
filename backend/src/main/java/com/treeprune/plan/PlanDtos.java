package com.treeprune.plan;

import java.util.List;
import java.util.UUID;

import com.treeprune.audit.AuditEvent;
import com.treeprune.common.Point;
import com.treeprune.guidance.PlanWarning;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public final class PlanDtos {
    private PlanDtos() {}

    public record BranchRequest(
            @NotNull UUID imageId,
            @NotNull PruningCategory category,
            @NotNull @Size(min = 2, max = 200) List<Point> path,
            String notes) {}

    public record CutRequest(
            @NotNull UUID imageId,
            UUID branchId,
            @NotNull PruningCategory category,
            @NotNull @DecimalMin("0") @DecimalMax("1") Double x,
            @NotNull @DecimalMin("0") @DecimalMax("1") Double y,
            @Size(max = 2000) String reason,
            @Size(max = 4000) String notes,
            List<SafetyFlag> safetyFlags,
            String clearanceReason,
            @DecimalMin("0") @DecimalMax("100") Double desiredClearanceFt,
            Source source,
            @DecimalMin("0") @DecimalMax("1") Double aiConfidence) {}

    public record ReviewRequest(@NotNull ReviewStatus decision, @Size(max = 2000) String note) {}

    public record ApproveRequest(@Size(max = 4000) String notes) {}

    public record PlanSummary(int totalCuts, int approved, int rejected, int proposed, int requiresProfessional) {}

    public record PlanView(PruningPlan plan, List<ProposedCut> cuts, PlanSummary summary, List<PlanWarning> warnings) {}

    public record AuditView(List<AuditEvent> events) {}
}
