package com.treeprune.plan;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.junit.jupiter.MockitoSettings;
import org.mockito.quality.Strictness;

import com.treeprune.audit.AuditRepository;
import com.treeprune.audit.AuditService;
import com.treeprune.common.ApiException;
import com.treeprune.guidance.GuidanceService;
import com.treeprune.image.ImageRepository;
import com.treeprune.image.TreeImage;
import com.treeprune.plan.PlanDtos.ApproveRequest;
import com.treeprune.plan.PlanDtos.CutRequest;
import com.treeprune.plan.PlanDtos.ReviewRequest;
import com.treeprune.tree.Tree;
import com.treeprune.tree.TreeRepository;

/** Business rules of Stage 2, tested without a database. */
@ExtendWith(MockitoExtension.class)
@MockitoSettings(strictness = Strictness.LENIENT)
class PlanServiceTest {
    @Mock PlanRepository plans;
    @Mock CutRepository cuts;
    @Mock BranchRepository branches;
    @Mock ImageRepository images;
    @Mock TreeRepository trees;
    @Mock GuidanceService guidance;
    @Mock AuditService audit;
    @Mock AuditRepository auditRepo;
    @InjectMocks PlanService service;

    UUID treeId = UUID.randomUUID();
    UUID imageId = UUID.randomUUID();
    PruningPlan draft;
    List<ProposedCut> stored = new ArrayList<>();

    @BeforeEach
    void setUp() {
        Tree t = new Tree();
        t.id = treeId;
        t.speciesCode = "LIVE_OAK";
        when(trees.findById(treeId)).thenReturn(Optional.of(t));

        TreeImage img = new TreeImage();
        img.id = imageId;
        img.treeId = treeId;
        when(images.findById(imageId)).thenReturn(Optional.of(img));

        draft = new PruningPlan();
        draft.id = UUID.randomUUID();
        draft.treeId = treeId;
        draft.version = 1;
        draft.status = PlanStatus.DRAFT;
        when(plans.findById(draft.id)).thenReturn(Optional.of(draft));

        when(cuts.findByPlanIdOrderByCreatedAtAsc(draft.id)).thenAnswer(i -> stored);
        when(cuts.save(any())).thenAnswer(i -> {
            ProposedCut c = i.getArgument(0);
            stored.removeIf(x -> x.id.equals(c.id));
            stored.add(c);
            return c;
        });
        stored.forEach(c -> when(cuts.findById(c.id)).thenReturn(Optional.of(c)));
    }

    private ProposedCut create(Source source, Double confidence) {
        ProposedCut c = service.createCut(draft.id, new CutRequest(imageId, null, PruningCategory.DEADWOOD,
                0.4, 0.5, "dead tips", null, List.of(), null, null, source, confidence), "Arborist A");
        when(cuts.findById(c.id)).thenReturn(Optional.of(c));
        return c;
    }

    @Test
    void aiSuggestionIsNeverCreatedApproved() {
        ProposedCut c = create(Source.AI, 0.91);
        assertThat(c.reviewStatus).isEqualTo(ReviewStatus.PROPOSED);
        assertThat(c.aiConfidence).isEqualTo(0.91);
        assertThat(c.label).isEqualTo("C-1");
    }

    @Test
    void manualCutDropsAiConfidence() {
        assertThat(create(Source.MANUAL, 0.5).aiConfidence).isNull();
    }

    @Test
    void safetyFlagMakesCutProfessionalOnly() {
        ProposedCut c = service.createCut(draft.id, new CutRequest(imageId, null, PruningCategory.LOW_CLEARANCE,
                0.4, 0.5, null, null, List.of(SafetyFlag.POWER_LINES), "DRIVEWAY", 14.0, null, null), "A");
        assertThat(c.requiresProfessional).isTrue();
        assertThat(c.clearanceReason).isEqualTo("DRIVEWAY");
    }

    @Test
    void editingAnApprovedCutResetsItToProposed() {
        ProposedCut c = create(Source.MANUAL, null);
        service.reviewCut(c.id, new ReviewRequest(ReviewStatus.APPROVED, "ok"), "Arborist A");
        assertThat(c.reviewStatus).isEqualTo(ReviewStatus.APPROVED);

        service.updateCut(c.id, new CutRequest(imageId, null, PruningCategory.DEADWOOD,
                0.45, 0.5, "moved", null, List.of(), null, null, null, null), "Arborist A");
        assertThat(c.reviewStatus).isEqualTo(ReviewStatus.PROPOSED);
        assertThat(c.reviewedBy).isNull();
    }

    @Test
    void anonymousUserCannotApproveACut() {
        ProposedCut c = create(Source.MANUAL, null);
        assertThatThrownBy(() -> service.reviewCut(c.id, new ReviewRequest(ReviewStatus.APPROVED, null), "anonymous"))
                .isInstanceOf(ApiException.class);
    }

    @Test
    void planNeedsAtLeastOneApprovedCut() {
        create(Source.MANUAL, null);
        assertThatThrownBy(() -> service.approvePlan(draft.id, new ApproveRequest(null), "Arborist A"))
                .isInstanceOf(ApiException.class).hasMessageContaining("at least one approved");
    }

    @Test
    void planCannotBeApprovedWithUnreviewedCuts() {
        ProposedCut first = create(Source.MANUAL, null);
        service.reviewCut(first.id, new ReviewRequest(ReviewStatus.APPROVED, null), "Arborist A");
        create(Source.AI, 0.7);
        assertThatThrownBy(() -> service.approvePlan(draft.id, new ApproveRequest(null), "Arborist A"))
                .isInstanceOf(ApiException.class).hasMessageContaining("unreviewed");
        verify(plans, never()).save(any());
    }

    @Test
    void approvedPlanIsFrozen() {
        ProposedCut c = create(Source.MANUAL, null);
        service.reviewCut(c.id, new ReviewRequest(ReviewStatus.APPROVED, null), "Arborist A");
        service.approvePlan(draft.id, new ApproveRequest("ok"), "Arborist A");
        assertThat(draft.status).isEqualTo(PlanStatus.APPROVED);
        assertThat(draft.approvedBy).isEqualTo("Arborist A");

        assertThatThrownBy(() -> create(Source.MANUAL, null))
                .isInstanceOf(ApiException.class).hasMessageContaining("audit record");
        verify(audit).record(anyString(), any(), org.mockito.ArgumentMatchers.eq("APPROVED"), anyString(), any());
    }
}
