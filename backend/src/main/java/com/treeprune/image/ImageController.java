package com.treeprune.image;

import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.HexFormat;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

import javax.imageio.ImageIO;

import org.springframework.core.io.Resource;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import com.treeprune.common.Actor;
import com.treeprune.common.ApiException;
import com.treeprune.plan.CutRepository;
import com.treeprune.tree.TreeRepository;

@RestController
@RequestMapping("/api")
public class ImageController {
    private static final Set<String> ALLOWED_TYPES = Set.of("image/jpeg", "image/png", "image/webp");

    public record ImageUpdate(String phase, String viewType, String caption) {}

    private final ImageRepository images;
    private final TreeRepository trees;
    private final CutRepository cuts;
    private final StorageService storage;

    public ImageController(ImageRepository images, TreeRepository trees, CutRepository cuts, StorageService storage) {
        this.images = images;
        this.trees = trees;
        this.cuts = cuts;
        this.storage = storage;
    }

    @GetMapping("/trees/{treeId}/images")
    public List<TreeImage> list(@PathVariable UUID treeId, @RequestParam(required = false) String phase) {
        return phase == null
                ? images.findByTreeIdOrderByUploadedAtAsc(treeId)
                : images.findByTreeIdAndPhaseOrderByUploadedAtAsc(treeId, phase.toUpperCase());
    }

    @PostMapping(path = "/trees/{treeId}/images", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    public List<TreeImage> upload(@PathVariable UUID treeId,
                                  @RequestParam("files") List<MultipartFile> files,
                                  @RequestParam(defaultValue = "BEFORE") String phase,
                                  @RequestParam(defaultValue = "FULL_TREE") String viewType,
                                  @RequestParam(required = false) String caption,
                                  @RequestHeader(value = Actor.HEADER, required = false) String user) throws IOException {
        if (!trees.existsById(treeId)) {
            throw ApiException.notFound("Tree", treeId);
        }
        String ph = check(phase, TreeImage.PHASES, "phase");
        String vt = check(viewType, TreeImage.VIEW_TYPES, "viewType");
        if (files == null || files.isEmpty()) {
            throw ApiException.badRequest("No files uploaded");
        }
        // Validate everything first so a bad file does not leave a half-finished batch.
        for (MultipartFile f : files) {
            if (f.isEmpty() || f.getContentType() == null || !ALLOWED_TYPES.contains(f.getContentType())) {
                throw ApiException.badRequest("Unsupported file '" + f.getOriginalFilename()
                        + "'. Upload JPEG, PNG or WebP photos (HEIC is not supported yet).");
            }
        }
        List<TreeImage> saved = new ArrayList<>();
        for (MultipartFile f : files) {
            byte[] bytes = f.getBytes();
            TreeImage img = new TreeImage();
            img.id = UUID.randomUUID();
            img.treeId = treeId;
            img.phase = ph;
            img.viewType = vt;
            img.caption = caption;
            img.originalName = f.getOriginalFilename();
            img.contentType = f.getContentType();
            img.sizeBytes = bytes.length;
            img.sha256 = sha256(bytes);
            BufferedImage decoded = ImageIO.read(new ByteArrayInputStream(bytes));
            if (decoded != null) {
                img.widthPx = decoded.getWidth();
                img.heightPx = decoded.getHeight();
            } else if (!"image/webp".equals(f.getContentType())) {
                throw ApiException.badRequest("File '" + f.getOriginalFilename() + "' is not a readable image");
            }
            img.storageKey = "trees/" + treeId + "/" + img.id + extension(f.getContentType());
            img.uploadedBy = Actor.orAnonymous(user);
            img.uploadedAt = OffsetDateTime.now();
            storage.put(img.storageKey, new ByteArrayInputStream(bytes));
            saved.add(images.save(img));
        }
        return saved;
    }

    @GetMapping("/images/{id}")
    public TreeImage get(@PathVariable UUID id) {
        return find(id);
    }

    @GetMapping("/images/{id}/content")
    public ResponseEntity<Resource> content(@PathVariable UUID id) {
        TreeImage img = find(id);
        Resource r = storage.get(img.storageKey);
        if (!r.exists()) {
            throw ApiException.notFound("Image file", id);
        }
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(img.contentType))
                .cacheControl(CacheControl.maxAge(java.time.Duration.ofDays(30)).cachePrivate())
                .body(r);
    }

    @PatchMapping("/images/{id}")
    public TreeImage update(@PathVariable UUID id, @RequestBody ImageUpdate req) {
        TreeImage img = find(id);
        if (req.phase() != null) img.phase = check(req.phase(), TreeImage.PHASES, "phase");
        if (req.viewType() != null) img.viewType = check(req.viewType(), TreeImage.VIEW_TYPES, "viewType");
        if (req.caption() != null) img.caption = req.caption();
        return images.save(img);
    }

    @DeleteMapping("/images/{id}")
    @Transactional
    public ResponseEntity<Map<String, String>> delete(@PathVariable UUID id) throws IOException {
        TreeImage img = find(id);
        if (cuts.existsByImageId(id)) {
            throw ApiException.conflict("This photo has proposed cuts on it. Remove those cuts first; "
                    + "photos referenced by a plan are kept for the audit record.");
        }
        images.delete(img);
        storage.delete(img.storageKey);
        return ResponseEntity.noContent().build();
    }

    private TreeImage find(UUID id) {
        return images.findById(id).orElseThrow(() -> ApiException.notFound("Image", id));
    }

    private static String check(String value, Set<String> allowed, String field) {
        String v = value.toUpperCase();
        if (!allowed.contains(v)) {
            throw ApiException.badRequest("Invalid " + field + " '" + value + "'. Allowed: " + allowed);
        }
        return v;
    }

    private static String extension(String contentType) {
        return switch (contentType) {
            case "image/png" -> ".png";
            case "image/webp" -> ".webp";
            default -> ".jpg";
        };
    }

    private static String sha256(byte[] bytes) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(bytes));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }
}
