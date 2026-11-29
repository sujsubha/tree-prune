# 1. MVP definition

## Objective
Give a homeowner or arborist one place to record a Live Oak, photograph it from several
angles, mark every proposed pruning cut on those photos, have a professional approve or
reject each cut, and keep the approved plan as an unchangeable record. Then document
the work and compare before/after. **It must be useful with no AI model at all.**

## MVP scope (Milestones 1–2)
| Stage | In MVP | Status in this repo |
|---|---|---|
| 1. Assessment | Tree record (ID/tag, species = Live Oak, location, date, inspector, condition, notes); multiple photos tagged by view (full tree, trunk, scaffold, lower canopy, branch close-up) | **Working** |
| 2. Plan & marking | Draw branch paths; mark cut points; category (deadwood / crossing-rubbing / low clearance / other); reason, notes, clearance target; safety flags; per-cut approve/reject; whole-plan review; plan approval freezes a version; audit trail | **Working** |
| 3. Execution | Mark each approved cut completed / skipped / modified; record actual location; upload during/after photos; deviations | Not built (next) |
| 4. Inspection | Side-by-side before/after with planned cuts overlaid; inspector checklist; basic report (print/PDF) | Not built (next) |
| Basic / Pro modes | Toggle; Basic gets plain language, safety notice, no approval controls | **Working** (UI-level only, no accounts) |
| Live Oak guidance | Oak-wilt season warning (Feb 1–Jun 30), wound-paint advice, professional-only flags | **Working**, content pending arborist review |

## Explicitly out of MVP
Accounts/login and organisations (designed, not built), AI detection (Milestone 3),
automated quality assessment (Milestone 4), video, offline/mobile app, maps, other species,
S3/AWS deployment, sharing links.

## Success criteria for the MVP demo
1. Create a tree and upload 3+ photos in under 2 minutes.
2. Mark 5 cuts across 2 photos, each with a category, reason and (where relevant) safety flag.
3. In Professional mode, approve/reject each cut and approve the plan; the plan is then read-only and the audit trail shows who did what.
4. Print the plan to PDF to share with an arborist.
5. (After Stage 3–4 land) record execution and produce a before/after report.
