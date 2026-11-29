package com.treeprune.site;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import com.treeprune.common.ApiException;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

@RestController
@RequestMapping("/api/sites")
public class SiteController {
    public record SiteRequest(@NotBlank @Size(max = 200) String name, @Size(max = 400) String address, String notes) {}

    private final SiteRepository repo;

    public SiteController(SiteRepository repo) {
        this.repo = repo;
    }

    @GetMapping
    public List<Site> list() {
        return repo.findAll(Sort.by("name"));
    }

    @GetMapping("/{id}")
    public Site get(@PathVariable UUID id) {
        return repo.findById(id).orElseThrow(() -> ApiException.notFound("Site", id));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Site create(@Valid @RequestBody SiteRequest req) {
        Site s = new Site();
        s.id = UUID.randomUUID();
        s.name = req.name().trim();
        s.address = req.address();
        s.notes = req.notes();
        s.createdAt = OffsetDateTime.now();
        return repo.save(s);
    }
}
