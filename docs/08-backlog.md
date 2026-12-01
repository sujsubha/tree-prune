# 8. Backlog (priority order)

Sized for one developer. Milestones follow the master spec. ✅ = done and tested.

## Milestone 1: architecture and planning ✅
Docs 01–09, development environment (Docker Compose, CI workflow).

## Milestone 2: functional MVP without AI
| # | Item | Status |
|---|---|---|
| 1 | Tree records, multi-photo upload, image display | ✅ |
| 2 | Manual branch annotation, cut-point marking, pruning plan, per-cut review, plan approval, audit | ✅ |
| 3 | First demo: create tree → photos → mark branch issue + cut → save → view later | ✅ |
| 4 | Material UI, OpenAPI, Mockito tests, CI | ✅ (CI not yet run on GitHub) |
| 5 | **AUTH-1** Spring Security + OAuth2/JWT, roles (homeowner, arborist, inspector, org admin), organisations | next |
| 6 | Stage 3 execution documentation (`executed_cut`) | next |
| 7 | Post-pruning photo upload flow + basic before/after report (HTML → PDF) | next |
| 8 | Sites UI (API exists); zoom/pan; keyboard placement of marks | later |

## Milestone 3: computer vision
CV-0 sharp-frame extraction from video · CV-1 export labels from the app (YOLO/COCO) · CV-2 label 300–500 Live Oak photos · CV-3 YOLOv8-seg branch baseline · CV-4 deadwood candidates · CV-5 crossing geometry · CV-6 calibration + `model_version` · CV-7 findings UI with accept/edit/reject · CV-8 corrected-label capture. Document accuracy and false-positive rates.

## Milestone 4: AI orchestration
LangGraph assessment workflow · structured LLM explanations with schema validation · species rule checks · human-in-the-loop approval · Spring AI where a single Java-side call is enough · inspection workflow. See [09-ai-integration.md](09-ai-integration.md).

## Milestone 5: post-pruning quality assessment
Before/after registration · planned vs actual per cut · stub / unexpected-removal detection · structured inspection report · professional sign-off.

## Milestone 6: cloud and pilot
AWS (ECS, RDS, S3) · logging/monitoring · real-tree pilot with arborists · accuracy and usability evaluation.
