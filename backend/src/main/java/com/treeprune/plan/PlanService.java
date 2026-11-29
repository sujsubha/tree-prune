package com.treeprune.plan;

import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.treeprune.audit.AuditRepository;
import com.treeprune.audit.AuditService;
import com.treeprune.common.ApiException;
import com.treeprune.common.Labels;
import com.treeprune.guidance.GuidanceService;
import com.treeprune.image.ImageRepository;
import com.treeprune.image.TreeImage;
import com.treeprune.plan.PlanDtos.*;
import com.treeprune.tree.Tree;
import com.treeprune.tree.TreeRepository;

/**
 * Stage 2 rules:
 *  - every cut is created PROPOSED, whatever its source (AI suggestions are never auto-approved);
 *  - editing an approved cut sends it back to PROPOSED;
 *  - a plan can be approved only when every cut is approved or rejected and at least one is approved;
 *  - an approved plan is frozen (audit record); changes need a new plan version.
 */
@Service
@Transactional
public class PlanService {
    private static final Set<String> CLEARANCE_REASONS =
            Set.of("WALKWAY", "DRIVEWAY", "ROOF", "STRUCTURE", "SIGNAGE", "SIGHTLINE", "OTHER");

    private final PlanRepository plans;
    private final CutRepository cuts;
    private final BranchRepository branches;
    private final ImageRepository images;
    private final TreeRepository trees;
    private final GuidanceService guidance;
    private final AuditService audit;
    private final AuditRepository auditRepo;

    public PlanService(PlanRepository plans, CutRepository cuts, BranchRepository branches, ImageRepository images,
                       TreeRepository trees, GuidanceService guidance, AuditService audit, AuditRepository auditRepo) {
        this.plans = plans;
        this.cuts = cuts;
        this.branches = branches;
        this.images = images;
        this.trees = trees;
        this.guidance = guidance;
        this.audit = audit;
        this.auditRepo = auditRepo;
    }

    // ---------- branches ----------

    @Transactional(readOnly = true)
    public List<Branch> listBranches(UUID treeId) {
        return branches.findByTreeIdOrderByCreatedAtAsc(treeId);
    }

    public Branch createBranch(UUID treeId, BranchRequest req, String actor) {
        tree(treeId);
        imageOfTree(req.imageId(), treeId);
        Branch b = new Branch();
        b.id = UUID.randomUUID();
        b.treeId = treeId;
        b.imageId = req.imageId();
        b.label = Labels.next("B", branches.findByTreeIdOrderByCreatedAtAsc(treeId).stream().map(x -> x.label).toList());
        b.category = req.category();
        b.path = req.path();
        b.source = Source.MANUAL;
        b.notes = req.notes();
        b.createdBy = actor;
        b.createdAt = OffsetDateTime.now();
        branches.save(b);
        audit.record("BRANCH", b.id, "CREATED", actor, Map.of("label", b.label, "category", b.category.name()));
        return b;
    }

    public Branch updateBranch(UUID branchId, BranchRequest req, String actor) {
        Branch b = branch(branchId);
        if (!b.imageId.equals(req.imageId())) {
            throw ApiException.badRequest("A branch cannot be moved to another photo; draw a new one instead.");
        }
        b.category = req.category();
        b.path = req.path();
        b.notes = req.notes();
        audit.record("BRANCH", b.id, "UPDATED", actor, Map.of("label", b.label));
        return branches.save(b);
    }

    public void deleteBranch(UUID branchId, String actor) {
        Branch b = branch(branchId);
        for (ProposedCut c : cuts.findByBranchId(branchId)) {
            if (plan(c.planId).status != PlanStatus.DRAFT) {
                throw ApiException.conflict("Branch " + b.label + " is referenced by an approved plan and is kept for the audit record.");
            }
        }
        branches.delete(b);
        audit.record("BRANCH", b.id, "DELETED", actor, Map.of("label", b.label));
    }

    // ---------- plans ----------

    @Transactional(readOnly = true)
    public List<PruningPlan> listPlans(UUID treeId) {
        return plans.findByTreeIdOrderByVersionDesc(treeId);
    }

    /** Latest plan for the tree, creating an empty draft v1 if the tree has none. */
    public PlanView currentPlan(UUID treeId, String actor) {
        tree(treeId);
        PruningPlan p = plans.findFirstByTreeIdOrderByVersionDesc(treeId)
                .orElseGet(() -> newPlan(treeId, 1, actor));
        return view(p);
    }

    /** Start a new draft version. If the latest plan is approved, its cuts are copied back to PROPOSED. */
    public PlanView newVersion(UUID treeId, String actor) {
        tree(treeId);
        PruningPlan latest = plans.findFirstByTreeIdOrderByVersionDesc(treeId).orElse(null);
        if (latest != null && latest.status == PlanStatus.DRAFT) {
            throw ApiException.conflict("Plan v" + latest.version + " is still a draft; edit that one.");
        }
        PruningPlan p = newPlan(treeId, latest == null ? 1 : latest.version + 1, actor);
        if (latest != null) {
            for (ProposedCut old : cuts.findByPlanIdOrderByCreatedAtAsc(latest.id)) {
                if (old.reviewStatus == ReviewStatus.REJECTED) continue;
                ProposedCut c = copy(old);
                c.planId = p.id;
                c.createdBy = actor;
                cuts.save(c);
            }
        }
        return view(p);
    }

    @Transactional(readOnly = true)
    public PlanView getPlan(UUID planId) {
        return view(plan(planId));
    }

    public PlanView approvePlan(UUID planId, ApproveRequest req, String actor) {
        requireNamedUser(actor, "approve a plan");
        PruningPlan p = draft(planId);
        List<ProposedCut> list = cuts.findByPlanIdOrderByCreatedAtAsc(planId);
        if (list.stream().noneMatch(c -> c.reviewStatus == ReviewStatus.APPROVED)) {
            throw ApiException.conflict("A plan needs at least one approved cut.");
        }
        long open = list.stream().filter(c -> c.reviewStatus == ReviewStatus.PROPOSED).count();
        if (open > 0) {
            throw ApiException.conflict(open + " cut(s) are still unreviewed. Approve or reject every cut first.");
        }
        for (PruningPlan old : plans.findByTreeIdAndStatus(p.treeId, PlanStatus.APPROVED)) {
            old.status = PlanStatus.SUPERSEDED;
            plans.save(old);
            audit.record("PLAN", old.id, "SUPERSEDED", actor, Map.of("by", p.id.toString()));
        }
        p.status = PlanStatus.APPROVED;
        p.approvedBy = actor;
        p.approvedAt = OffsetDateTime.now();
        if (req != null && req.notes() != null) p.notes = req.notes();
        plans.save(p);
        audit.record("PLAN", p.id, "APPROVED", actor, Map.of("version", p.version, "cuts", list.size()));
        return view(p);
    }

    @Transactional(readOnly = true)
    public AuditView auditTrail(UUID planId) {
        PruningPlan p = plan(planId);
        List<UUID> ids = new ArrayList<>();
        ids.add(p.id);
        cuts.findByPlanIdOrderByCreatedAtAsc(planId).forEach(c -> ids.add(c.id));
        return new AuditView(auditRepo.findByEntityIdInOrderByCreatedAtAsc(ids));
    }

    // ---------- cuts ----------

    public ProposedCut createCut(UUID planId, CutRequest req, String actor) {
        PruningPlan p = draft(planId);
        imageOfTree(req.imageId(), p.treeId);
        ProposedCut c = new ProposedCut();
        c.id = UUID.randomUUID();
        c.planId = planId;
        c.label = Labels.next("C", cuts.findByPlanIdOrderByCreatedAtAsc(planId).stream().map(x -> x.label).toList());
        c.source = req.source() == null ? Source.MANUAL : req.source();
        c.aiConfidence = c.source == Source.AI ? req.aiConfidence() : null;
        apply(c, req, p.treeId);
        c.reviewStatus = ReviewStatus.PROPOSED; // never auto-approved
        c.createdBy = actor;
        c.createdAt = OffsetDateTime.now();
        c.updatedAt = c.createdAt;
        cuts.save(c);
        audit.record("CUT", c.id, "CREATED", actor, cutDetail(c));
        return c;
    }

    public ProposedCut updateCut(UUID cutId, CutRequest req, String actor) {
        ProposedCut c = cut(cutId);
        PruningPlan p = draft(c.planId);
        imageOfTree(req.imageId(), p.treeId);
        boolean wasApproved = c.reviewStatus == ReviewStatus.APPROVED;
        apply(c, req, p.treeId);
        if (wasApproved) {
            c.reviewStatus = ReviewStatus.PROPOSED;
            c.reviewedBy = null;
            c.reviewedAt = null;
            c.reviewNote = "Edited after approval; needs re-review.";
        }
        c.updatedAt = OffsetDateTime.now();
        cuts.save(c);
        Map<String, Object> d = cutDetail(c);
        if (wasApproved) d.put("approvalReset", true);
        audit.record("CUT", c.id, "UPDATED", actor, d);
        return c;
    }

    public void deleteCut(UUID cutId, String actor) {
        ProposedCut c = cut(cutId);
        draft(c.planId);
        cuts.delete(c);
        audit.record("CUT", c.id, "DELETED", actor, cutDetail(c));
    }

    public ProposedCut reviewCut(UUID cutId, ReviewRequest req, String actor) {
        ProposedCut c = cut(cutId);
        draft(c.planId);
        if (req.decision() != ReviewStatus.PROPOSED) {
            requireNamedUser(actor, "review a cut");
        }
        c.reviewStatus = req.decision();
        c.reviewNote = req.note();
        c.reviewedBy = req.decision() == ReviewStatus.PROPOSED ? null : actor;
        c.reviewedAt = req.decision() == ReviewStatus.PROPOSED ? null : OffsetDateTime.now();
        c.updatedAt = OffsetDateTime.now();
        cuts.save(c);
        Map<String, Object> d = new LinkedHashMap<>();
        d.put("label", c.label);
        d.put("decision", req.decision().name());
        if (req.note() != null) d.put("note", req.note());
        audit.record("CUT", c.id, "REVIEWED", actor, d);
        return c;
    }

    // ---------- helpers ----------

    private void apply(ProposedCut c, CutRequest req, UUID treeId) {
        if (req.branchId() != null) {
            Branch b = branch(req.branchId());
            if (!b.treeId.equals(treeId)) throw ApiException.badRequest("Branch belongs to another tree");
        }
        c.imageId = req.imageId();
        c.branchId = req.branchId();
        c.category = req.category();
        c.x = req.x();
        c.y = req.y();
        c.reason = req.reason();
        c.notes = req.notes();
        c.safetyFlags = req.safetyFlags() == null ? new ArrayList<>() : new ArrayList<>(Set.copyOf(req.safetyFlags()));
        c.requiresProfessional = !c.safetyFlags.isEmpty();
        if (req.category() == PruningCategory.LOW_CLEARANCE) {
            if (req.clearanceReason() != null && !CLEARANCE_REASONS.contains(req.clearanceReason())) {
                throw ApiException.badRequest("Invalid clearanceReason. Allowed: " + CLEARANCE_REASONS);
            }
            c.clearanceReason = req.clearanceReason();
            c.desiredClearanceFt = req.desiredClearanceFt();
        } else {
            c.clearanceReason = null;
            c.desiredClearanceFt = null;
        }
    }

    private PlanView view(PruningPlan p) {
        List<ProposedCut> list = cuts.findByPlanIdOrderByCreatedAtAsc(p.id);
        Tree t = tree(p.treeId);
        int approved = 0, rejected = 0, proposed = 0, pro = 0;
        for (ProposedCut c : list) {
            switch (c.reviewStatus) {
                case APPROVED -> approved++;
                case REJECTED -> rejected++;
                case PROPOSED -> proposed++;
            }
            if (c.requiresProfessional && c.reviewStatus != ReviewStatus.REJECTED) pro++;
        }
        return new PlanView(p, list, new PlanSummary(list.size(), approved, rejected, proposed, pro),
                guidance.warningsFor(t.speciesCode, list));
    }

    private PruningPlan newPlan(UUID treeId, int version, String actor) {
        PruningPlan p = new PruningPlan();
        p.id = UUID.randomUUID();
        p.treeId = treeId;
        p.version = version;
        p.status = PlanStatus.DRAFT;
        p.title = "Pruning plan v" + version;
        p.createdAt = OffsetDateTime.now();
        plans.save(p);
        audit.record("PLAN", p.id, "CREATED", actor, Map.of("version", version));
        return p;
    }

    private static ProposedCut copy(ProposedCut o) {
        ProposedCut c = new ProposedCut();
        c.id = UUID.randomUUID();
        c.imageId = o.imageId;
        c.branchId = o.branchId;
        c.label = o.label;
        c.category = o.category;
        c.x = o.x;
        c.y = o.y;
        c.reason = o.reason;
        c.notes = o.notes;
        c.source = o.source;
        c.aiConfidence = o.aiConfidence;
        c.safetyFlags = new ArrayList<>(o.safetyFlags);
        c.requiresProfessional = o.requiresProfessional;
        c.clearanceReason = o.clearanceReason;
        c.desiredClearanceFt = o.desiredClearanceFt;
        c.reviewStatus = ReviewStatus.PROPOSED;
        c.createdAt = OffsetDateTime.now();
        c.updatedAt = c.createdAt;
        return c;
    }

    private static Map<String, Object> cutDetail(ProposedCut c) {
        Map<String, Object> d = new LinkedHashMap<>();
        d.put("label", c.label);
        d.put("category", c.category.name());
        d.put("x", c.x);
        d.put("y", c.y);
        d.put("imageId", c.imageId.toString());
        d.put("source", c.source.name());
        d.put("safetyFlags", c.safetyFlags.stream().map(Enum::name).toList());
        return d;
    }

    private static void requireNamedUser(String actor, String what) {
        if (actor == null || actor.isBlank() || "anonymous".equals(actor)) {
            throw ApiException.badRequest("Enter your name (top right) to " + what + "; it is recorded in the audit trail.");
        }
    }

    private Tree tree(UUID id) {
        return trees.findById(id).orElseThrow(() -> ApiException.notFound("Tree", id));
    }

    private TreeImage imageOfTree(UUID imageId, UUID treeId) {
        TreeImage img = images.findById(imageId).orElseThrow(() -> ApiException.notFound("Image", imageId));
        if (!img.treeId.equals(treeId)) throw ApiException.badRequest("Photo belongs to another tree");
        return img;
    }

    private PruningPlan plan(UUID id) {
        return plans.findById(id).orElseThrow(() -> ApiException.notFound("Plan", id));
    }

    private PruningPlan draft(UUID id) {
        PruningPlan p = plan(id);
        if (p.status != PlanStatus.DRAFT) {
            throw ApiException.conflict("Plan v" + p.version + " is " + p.status
                    + " and kept unchanged as an audit record. Start a new plan version to make changes.");
        }
        return p;
    }

    private ProposedCut cut(UUID id) {
        return cuts.findById(id).orElseThrow(() -> ApiException.notFound("Cut", id));
    }

    private Branch branch(UUID id) {
        return branches.findById(id).orElseThrow(() -> ApiException.notFound("Branch", id));
    }
}
