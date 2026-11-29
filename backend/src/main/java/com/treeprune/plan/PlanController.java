package com.treeprune.plan;

import java.util.List;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import com.treeprune.common.Actor;
import com.treeprune.plan.PlanDtos.*;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api")
public class PlanController {
    private final PlanService service;

    public PlanController(PlanService service) {
        this.service = service;
    }

    // branches
    @GetMapping("/trees/{treeId}/branches")
    public List<Branch> branches(@PathVariable UUID treeId) {
        return service.listBranches(treeId);
    }

    @PostMapping("/trees/{treeId}/branches")
    @ResponseStatus(HttpStatus.CREATED)
    public Branch createBranch(@PathVariable UUID treeId, @Valid @RequestBody BranchRequest req,
                               @RequestHeader(value = Actor.HEADER, required = false) String user) {
        return service.createBranch(treeId, req, Actor.orAnonymous(user));
    }

    @PutMapping("/branches/{id}")
    public Branch updateBranch(@PathVariable UUID id, @Valid @RequestBody BranchRequest req,
                               @RequestHeader(value = Actor.HEADER, required = false) String user) {
        return service.updateBranch(id, req, Actor.orAnonymous(user));
    }

    @DeleteMapping("/branches/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteBranch(@PathVariable UUID id, @RequestHeader(value = Actor.HEADER, required = false) String user) {
        service.deleteBranch(id, Actor.orAnonymous(user));
    }

    // plans
    @GetMapping("/trees/{treeId}/plans")
    public List<PruningPlan> plans(@PathVariable UUID treeId) {
        return service.listPlans(treeId);
    }

    @GetMapping("/trees/{treeId}/plans/current")
    public PlanView current(@PathVariable UUID treeId, @RequestHeader(value = Actor.HEADER, required = false) String user) {
        return service.currentPlan(treeId, Actor.orAnonymous(user));
    }

    @PostMapping("/trees/{treeId}/plans")
    @ResponseStatus(HttpStatus.CREATED)
    public PlanView newVersion(@PathVariable UUID treeId, @RequestHeader(value = Actor.HEADER, required = false) String user) {
        return service.newVersion(treeId, Actor.orAnonymous(user));
    }

    @GetMapping("/plans/{planId}")
    public PlanView plan(@PathVariable UUID planId) {
        return service.getPlan(planId);
    }

    @PostMapping("/plans/{planId}/approve")
    public PlanView approve(@PathVariable UUID planId, @Valid @RequestBody(required = false) ApproveRequest req,
                            @RequestHeader(value = Actor.HEADER, required = false) String user) {
        return service.approvePlan(planId, req, Actor.orAnonymous(user));
    }

    @GetMapping("/plans/{planId}/audit")
    public AuditView audit(@PathVariable UUID planId) {
        return service.auditTrail(planId);
    }

    // cuts
    @PostMapping("/plans/{planId}/cuts")
    @ResponseStatus(HttpStatus.CREATED)
    public ProposedCut createCut(@PathVariable UUID planId, @Valid @RequestBody CutRequest req,
                                 @RequestHeader(value = Actor.HEADER, required = false) String user) {
        return service.createCut(planId, req, Actor.orAnonymous(user));
    }

    @PutMapping("/cuts/{id}")
    public ProposedCut updateCut(@PathVariable UUID id, @Valid @RequestBody CutRequest req,
                                 @RequestHeader(value = Actor.HEADER, required = false) String user) {
        return service.updateCut(id, req, Actor.orAnonymous(user));
    }

    @DeleteMapping("/cuts/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteCut(@PathVariable UUID id, @RequestHeader(value = Actor.HEADER, required = false) String user) {
        service.deleteCut(id, Actor.orAnonymous(user));
    }

    @PostMapping("/cuts/{id}/review")
    public ProposedCut review(@PathVariable UUID id, @Valid @RequestBody ReviewRequest req,
                              @RequestHeader(value = Actor.HEADER, required = false) String user) {
        return service.reviewCut(id, req, Actor.orAnonymous(user));
    }
}
