package com.treeprune.tree;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import com.treeprune.common.ApiException;
import com.treeprune.image.ImageRepository;
import com.treeprune.site.SiteRepository;

import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

@RestController
@RequestMapping("/api")
public class TreeController {

    public record TreeRequest(
            @NotBlank @Size(max = 80) String tag,
            String speciesCode,
            UUID siteId,
            @Size(max = 400) String locationText,
            @DecimalMin("-90") @DecimalMax("90") Double latitude,
            @DecimalMin("-180") @DecimalMax("180") Double longitude,
            Tree.Condition condition,
            @Size(max = 160) String inspector,
            OffsetDateTime assessedAt,
            String notes) {}

    /** List row: the tree plus counts the list screen needs. */
    public record TreeSummary(Tree tree, long beforePhotoCount, long afterPhotoCount) {}

    private final TreeRepository trees;
    private final SpeciesRepository species;
    private final SiteRepository sites;
    private final ImageRepository images;

    public TreeController(TreeRepository trees, SpeciesRepository species, SiteRepository sites, ImageRepository images) {
        this.trees = trees;
        this.species = species;
        this.sites = sites;
        this.images = images;
    }

    @GetMapping("/species")
    public List<Species> species() {
        return species.findByEnabledTrue();
    }

    @GetMapping("/trees")
    public List<TreeSummary> list(@RequestParam(required = false) UUID siteId) {
        List<Tree> list = siteId == null ? trees.findAllByOrderByUpdatedAtDesc() : trees.findBySiteIdOrderByUpdatedAtDesc(siteId);
        return list.stream()
                .map(t -> new TreeSummary(t,
                        images.countByTreeIdAndPhase(t.id, "BEFORE"),
                        images.countByTreeIdAndPhase(t.id, "AFTER")))
                .toList();
    }

    @GetMapping("/trees/{id}")
    public Tree get(@PathVariable UUID id) {
        return find(id);
    }

    @PostMapping("/trees")
    @ResponseStatus(HttpStatus.CREATED)
    public Tree create(@Valid @RequestBody TreeRequest req) {
        Tree t = new Tree();
        t.id = UUID.randomUUID();
        t.createdAt = OffsetDateTime.now();
        apply(t, req);
        return trees.save(t);
    }

    @PutMapping("/trees/{id}")
    public Tree update(@PathVariable UUID id, @Valid @RequestBody TreeRequest req) {
        Tree t = find(id);
        apply(t, req);
        return trees.save(t);
    }

    @DeleteMapping("/trees/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable UUID id) {
        trees.delete(find(id));
    }

    private Tree find(UUID id) {
        return trees.findById(id).orElseThrow(() -> ApiException.notFound("Tree", id));
    }

    private void apply(Tree t, TreeRequest req) {
        String code = req.speciesCode() == null || req.speciesCode().isBlank() ? "LIVE_OAK" : req.speciesCode();
        Species s = species.findById(code).orElseThrow(() -> ApiException.badRequest("Unknown species: " + code));
        if (!s.enabled) {
            throw ApiException.badRequest("Species not yet supported: " + code);
        }
        if (req.siteId() != null && !sites.existsById(req.siteId())) {
            throw ApiException.badRequest("Unknown site: " + req.siteId());
        }
        t.tag = req.tag().trim();
        t.speciesCode = code;
        t.siteId = req.siteId();
        t.locationText = req.locationText();
        t.latitude = req.latitude();
        t.longitude = req.longitude();
        t.condition = req.condition() == null ? Tree.Condition.UNKNOWN : req.condition();
        t.inspector = req.inspector();
        t.assessedAt = req.assessedAt() == null ? OffsetDateTime.now() : req.assessedAt();
        t.notes = req.notes();
        t.updatedAt = OffsetDateTime.now();
    }
}
