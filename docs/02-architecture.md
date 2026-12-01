# 2. System architecture

## Shape: a modular monolith + one CV service

```
 Browser (React + TS + Material UI, SVG annotation)
        │  /api (JSON, multipart)
        ▼
 Spring Boot backend  ── modules (Java packages) ───────────────────────────
   tree · site · image · plan (branches, cuts, plans) · guidance · audit · system
        │ JPA/Flyway            │ StorageService             │ REST (later: async jobs)
        ▼                       ▼                            ▼
   PostgreSQL              Local volume  →  S3          ai-services/computer-vision (FastAPI)
                                                       YOLOv8/PyTorch/OpenCV models (Milestone 3)
                                                       ai-services/orchestration: LangGraph (Milestone 4)
```

**Why this shape**
- *One deployable backend*: one developer, one database, transactional rules (e.g. "an approved plan can't change") are easy to enforce. Packages are the module boundaries; each owns its tables. Splitting later is possible but not planned.
- *CV is separate* because it has a different language, release cadence and hardware profile (GPU). The backend talks to it only through a small versioned REST contract (`/health`, `/v1/detect`), so models can change without touching the app.
- *Storage behind an interface* (`StorageService`): local disk/Docker volume today, S3 on AWS later.
- *Species rules are plug-ins* (`guidance.SpeciesGuidance`). The core knows nothing about oaks; `LiveOakGuidance` supplies oak-wilt warnings. A new species = a `species` row + one guidance class (+ CV classes).

AI orchestration (LangGraph, Spring AI) and storage choices (S3, pgvector, Redis) are in
[09-ai-integration.md](09-ai-integration.md).

## Key design decisions
1. **Normalised coordinates (0..1)** for every point/path/box, relative to the photo as displayed (EXIF orientation applied by the browser). Resolution-independent and ready for CV output. *The CV pipeline must apply EXIF orientation before inference* to match.
2. **Suggestion ≠ decision.** Every cut is created `PROPOSED` regardless of source (`MANUAL` or `AI`). Only an explicit review call by a named user sets `APPROVED`/`REJECTED`. Editing an approved cut resets it to `PROPOSED`.
3. **Plans are versioned and frozen.** Approving plan v*n* requires every cut reviewed and at least one approved; it then becomes read-only. Changes require v*n+1* (non-rejected cuts are copied as `PROPOSED`); the previous approved version becomes `SUPERSEDED`. Execution records (Stage 3) will reference the frozen plan's cuts and be stored separately, so the plan itself never changes.
4. **Append-only audit table** (`audit_event`) for every create/update/review/approve.
5. **Branches belong to the tree, cuts belong to a plan.** A cut stores its own coordinates, so later branch edits never alter an approved cut point.
6. **Warnings, not blocks.** Guidance produces `STOP / CAUTION / INFO` warnings with a cited source. Software doesn't approve or forbid cuts; people do.
7. **No auth yet, by choice.** The acting user's name is sent in `X-User-Name` purely to make audit records meaningful in demos. This is not security; see backlog AUTH-1.

## Data model (target ERD)
Implemented tables are marked ✅; the rest are designed for the next milestones.

```mermaid
erDiagram
  ORGANIZATION ||--o{ USER : has
  ORGANIZATION ||--o{ SITE : owns
  SITE ||--o{ TREE : contains
  SPECIES ||--o{ TREE : classifies
  TREE ||--o{ TREE_IMAGE : "photographed in"
  TREE ||--o{ ASSESSMENT : "assessed in"
  ASSESSMENT ||--o{ FINDING : produces
  FINDING }o--|| TREE_IMAGE : "located on"
  FINDING }o--o| MODEL_VERSION : "detected by"
  TREE ||--o{ BRANCH : has
  BRANCH }o--|| TREE_IMAGE : "drawn on"
  TREE ||--o{ PRUNING_PLAN : "planned in"
  PRUNING_PLAN ||--o{ PROPOSED_CUT : contains
  PROPOSED_CUT }o--|| TREE_IMAGE : "marked on"
  PROPOSED_CUT }o--o| BRANCH : targets
  PROPOSED_CUT }o--o| FINDING : "derived from"
  PROPOSED_CUT ||--o| EXECUTED_CUT : "carried out as"
  EXECUTED_CUT }o--o| TREE_IMAGE : "evidenced by"
  PRUNING_PLAN ||--o{ INSPECTION : "inspected by"
  INSPECTION ||--o{ QUALITY_FINDING : records
  QUALITY_FINDING }o--o| PROPOSED_CUT : about
  INSPECTION ||--o| REPORT : generates
  AUDIT_EVENT }o--|| ANY_ENTITY : logs
```

| Entity | Status | Key fields |
|---|---|---|
| species ✅ | seeded `LIVE_OAK` | code, common/scientific name, enabled |
| site ✅ (API only) | | name, address, notes (+ organization_id later) |
| tree ✅ | | tag (human Tree ID), species_code, site_id, location text, lat/lng, condition, inspector, assessed_at, notes |
| tree_image ✅ | | tree_id, phase BEFORE/DURING/AFTER, view_type, size, width/height, sha256, storage_key, uploaded_by/at |
| branch ✅ | | tree_id, image_id, label B-n, category, path (jsonb points), source, ai_confidence, notes |
| pruning_plan ✅ | | tree_id, version, status DRAFT/APPROVED/SUPERSEDED, approved_by/at |
| proposed_cut ✅ | | plan_id, image_id, branch_id, label C-n, category, x/y, reason, notes, source, ai_confidence, safety_flags (jsonb), requires_professional, clearance_reason, desired_clearance_ft, review_status, reviewed_by/at, review_note |
| audit_event ✅ | | entity_type, entity_id, action, actor, detail (jsonb), created_at |
| executed_cut | next | proposed_cut_id, status COMPLETED/SKIPPED/MODIFIED, actual x/y + image_id, deviation note, performed_by/at |
| inspection, quality_finding, report | next | inspection result, checklist answers, per-cut findings (removed? stub? unexpected removal?), report snapshot |
| assessment, finding, model_version | Milestone 3 | AI/manual findings with category, region, confidence, explanation, next action, verification status; model name/version/metrics |
| organization, user, membership | AUTH-1 | role (HOMEOWNER, ARBORIST, INSPECTOR, ORG_ADMIN); every top-level row gets organization_id for data separation |

## Security plan (not built yet)
OIDC login (Cognito or Keycloak), Spring Security with roles; organisation id on sites/trees and enforced in every repository query; photos served only through the API (already true) with signed S3 URLs later; approval endpoints restricted to ARBORIST/INSPECTOR roles.

## Deployment path
Local: `docker compose up`. AWS later (when a pilot needs it): ECS Fargate (backend, web), RDS PostgreSQL, S3 for photos, CV service on ECS (CPU) or a GPU instance/SageMaker endpoint only when a model justifies it.
