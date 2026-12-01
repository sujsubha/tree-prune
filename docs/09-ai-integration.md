# 9. AI service integration design

How computer vision, LLMs and the Java backend fit together. Only the CV contract stub
exists today; everything else is the plan for Milestones 3–5.

## Ownership (one place for each concern)
| Concern | Owner | Why |
|---|---|---|
| Users, trees, plans, cuts, approvals, audit, business rules | **Spring Boot** | Single source of truth; PostgreSQL is authoritative |
| Image processing, detection, segmentation, before/after comparison | **Python CV service** (FastAPI, PyTorch, Ultralytics YOLO, OpenCV) | Different language, hardware and release cycle |
| Multi-step AI workflows (assessment, inspection) | **LangGraph**, in `ai-services/orchestration` (Milestone 4) | Stateful graphs with human-in-the-loop pauses; Python next to the CV code |
| Short, single LLM calls from Java (e.g. plain-language summary of an approved plan) | **Spring AI** (Milestone 4, only if needed) | Avoids a network hop for simple calls |

Rule: **a workflow lives in exactly one framework.** Spring AI is never used to re-implement a
LangGraph workflow. The backend starts workflows and stores their results; it does not orchestrate them.

## Flow: assessment workflow (Milestone 4)
```
Frontend ──POST /api/trees/{id}/assessments──► Spring Boot
                                                 │ creates Assessment(status=RUNNING), returns id
                                                 ▼
                         orchestration service (LangGraph)  POST /v1/workflows/assessment
                           1. GET photos (signed URLs from backend)
                           2. CV service /v1/detect  ──► candidate findings (boxes/masks, confidence)
                           3. LLM: explain each finding in plain language  (structured JSON, schema-validated)
                           4. species rules + safety checks (calls backend /api/guidance, same rules as today)
                           5. returns findings  ──► backend POST /internal/assessments/{id}/findings
                                                 ▼
Spring Boot stores Finding(source=AI, status=UNVERIFIED) ─► UI shows dashed "suggestion" overlays
User accepts / edits / rejects ─► accepted finding can become a ProposedCut (always PROPOSED)
```
The LLM never sets approval state. There is no endpoint it could call to do so: approval
endpoints require a named human reviewer (and, after AUTH-1, an arborist role).

## Contracts
- **CV service** (exists as a stub): `POST /v1/detect` → `{status, model, capability: NONE|PROTOTYPE|VALIDATED, findings[]}`; see [04-api.md](04-api.md).
- **Orchestration** (planned): `POST /v1/workflows/{assessment|inspection}` `{tree_id, plan_id?, image_urls[]}` → `{run_id}`; results posted back to the backend; `GET /v1/workflows/runs/{id}` for status.
- **LLM output schema** (planned, Pydantic + JSON Schema): `{finding_ref, explanation_basic, explanation_pro, uncertainty_note, suggested_next_action, needs_professional: bool}`. Output that fails validation is dropped and logged, never shown.
- Providers configurable through environment variables (`LLM_PROVIDER`, `LLM_MODEL`); no keys in the repo.

## Storage decisions
- **PostgreSQL**: authoritative for all application data (today).
- **S3**: photos and report files once deployed to AWS; local Docker volume until then (`StorageService` interface already in place).
- **pgvector**: only when semantic search over guidance documents or inspection history is built. Not installed yet.
- **Redis**: not used. Revisit only if workflow state or caching needs it.

## Image source
Users mostly have video. The MVP uses still photos. A later feature extracts sharp frames
from video (OpenCV: sample frames, score blur with the variance of the Laplacian, drop near-duplicates)
and offers them as photos for the same workflow. Backlog item CV-0.
