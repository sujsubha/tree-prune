# Development progress

Updated: 2026-12-01. Only items that exist **and** are tested are marked done.

## Done
| Feature | How it is verified |
|---|---|
| Tree record CRUD (Live Oak only) | API smoke test, browser walk-through |
| Multi-photo upload with view type and stage; gallery shows cuts marked per photo | smoke test, browser |
| Branch path drawing and vertex editing | browser |
| Cut points: create, drag, edit, categories, reasons, clearance target, safety flags | smoke test, browser |
| Per-cut review; plan approval freezes the version; new versions; audit trail | smoke test, Mockito unit tests, browser |
| Annotated photos persist and are shown again after a reload | browser (`annotations persist after reload`) |
| Basic / Professional modes (UI level) | browser |
| Live Oak oak-wilt and general safety warnings | unit tests (content still needs arborist review) |
| Material UI frontend | build + browser |
| OpenAPI document `/v3/api-docs`, Swagger UI `/swagger-ui.html` | manual check |
| CV service contract stub (`NO_MODEL`) | pytest |
| Docker Compose stack | ran locally with prebuilt artifacts (see README note) |
| GitHub Actions CI (backend tests, frontend build, pytest, API smoke test) | **written, not yet run on GitHub** |

## Next (Milestone 2 remainder)
1. Authentication and roles (Spring Security, OAuth2/JWT); organisation data separation.
2. Stage 3: execution records per approved cut (completed / skipped / modified, actual location, photos).
3. Stage 4: before/after view and basic inspection report.

## Known limitations
- No login yet: the "Your name" field only fills audit records. Don't expose the app publicly.
- No AI detection. The CV service always returns no findings.
- No zoom/pan for large photos; HEIC not accepted.
- Safety guidance is a summary pending arborist review.
