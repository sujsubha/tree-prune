# 8. Phased implementation backlog

Sized for one developer. ✅ done in this repo.

## Milestone 1 — Product & architecture ✅
Docs 01–07 in this folder.

## Milestone 2 — Functional app without AI
| ID | Item | Status |
|---|---|---|
| M2-1 | Tree record CRUD | ✅ |
| M2-2 | Multi-photo upload, view types, phases, gallery | ✅ |
| M2-3 | Branch path drawing + vertex editing | ✅ |
| M2-4 | Cut points: create, drag, edit, categories, safety flags, clearance fields | ✅ |
| M2-5 | Per-cut review, plan approval, versioning, freeze, audit trail | ✅ |
| M2-6 | Plan review page + print to PDF | ✅ |
| M2-7 | Basic/Professional modes (UI) | ✅ |
| M2-8 | **Stage 3**: execution checklist: completed/skipped/modified per approved cut, actual location, during/after photos, deviations (`executed_cut` table) | next |
| M2-9 | **Stage 4**: before/after side-by-side with planned cuts overlaid, inspector checklist, overall result | next |
| M2-10 | Inspection report (HTML → PDF) | next |
| M2-11 | Integration tests with Testcontainers in CI (GitHub Actions) | next |
| AUTH-1 | OIDC login, roles, organisations, data separation | after M2 |
| UX-1 | Zoom/pan on large photos; touch tuning for tablets | after M2 |
| UX-2 | Sites UI (API exists) | after M2 |
| UX-3 | Keyboard alternative for placing/moving marks | after M2 |

## Milestone 3 — CV prototype
CV-1 export labels from app (YOLO/COCO) · CV-2 label 300–500 photos · CV-3 YOLOv8-seg branch baseline · CV-4 deadwood candidate model · CV-5 crossing geometry · CV-6 calibration + `model_version` · CV-7 async detect job + findings UI (dashed suggestions, accept/edit/reject) · CV-8 corrected-label capture.

## Milestone 4 — Post-pruning quality
Q-1 before/after registration · Q-2 planned-vs-observed per cut · Q-3 stub/fresh-cut detection · Q-4 structured quality report · Q-5 professional review workflow.

## Milestone 5 — Pilot
P-1 pilot with arborist(s) on real trees · P-2 accuracy/false-positive study · P-3 safety-warning validation · P-4 usability sessions (Basic and Pro) · P-5 AWS deployment.
