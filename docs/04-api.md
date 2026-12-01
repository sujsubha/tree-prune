# 4. REST API

Base path `/api`. JSON unless noted. Errors: `{"status":409,"error":"Conflict","message":"…"}`.
Header `X-User-Name` identifies the actor for audit fields (temporary, until auth).
Coordinates are normalised 0..1. ✅ = implemented and covered by `scripts/smoke-test.sh`.

## Trees, sites, species
| Method | Path | Notes |
|---|---|---|
| GET ✅ | `/species` | Enabled species (Live Oak) |
| GET ✅ | `/sites` · POST ✅ `/sites` · GET ✅ `/sites/{id}` | No UI yet |
| GET ✅ | `/trees?siteId=` | List with before/after photo counts |
| POST ✅ | `/trees` | `{tag, speciesCode?, siteId?, locationText, latitude, longitude, condition, inspector, assessedAt, notes}` |
| GET/PUT/DELETE ✅ | `/trees/{id}` | Delete cascades photos, branches, plans |

## Photos
| Method | Path | Notes |
|---|---|---|
| POST ✅ | `/trees/{id}/images` | multipart: `files` (1..n), `phase` BEFORE/DURING/AFTER, `viewType`, `caption`. JPEG/PNG/WebP ≤25 MB each; batch validated before any file is stored |
| GET ✅ | `/trees/{id}/images?phase=` | |
| GET ✅ | `/images/{id}` · `/images/{id}/content` | Metadata · the file |
| PATCH ✅ | `/images/{id}` | `{phase?, viewType?, caption?}` |
| DELETE ✅ | `/images/{id}` | 409 if any cut references the photo |

## Branches
| Method | Path | Notes |
|---|---|---|
| GET/POST ✅ | `/trees/{id}/branches` | `{imageId, category, path:[{x,y}…≥2], notes}` → label `B-n` |
| PUT/DELETE ✅ | `/branches/{id}` | Can't move to another photo; delete blocked if an approved plan references it |

## Plans and cuts
| Method | Path | Notes |
|---|---|---|
| GET ✅ | `/trees/{id}/plans` | All versions |
| GET ✅ | `/trees/{id}/plans/current` | Latest version; creates draft v1 if none. Returns **PlanView** `{plan, cuts[], summary, warnings[]}` |
| POST ✅ | `/trees/{id}/plans` | New draft version (409 if a draft exists); copies non-rejected cuts as PROPOSED |
| GET ✅ | `/plans/{id}` | PlanView |
| POST ✅ | `/plans/{id}/approve` | `{notes}`; named user; all cuts reviewed, ≥1 approved; freezes plan, supersedes previous approved |
| GET ✅ | `/plans/{id}/audit` | Audit events for the plan and its cuts |
| POST ✅ | `/plans/{id}/cuts` | `{imageId, branchId?, category, x, y, reason, notes, safetyFlags[], clearanceReason?, desiredClearanceFt?, source?, aiConfidence?}` → always `PROPOSED` |
| PUT/DELETE ✅ | `/cuts/{id}` | Draft plans only (409 otherwise). Editing an approved cut resets it to PROPOSED |
| POST ✅ | `/cuts/{id}/review` | `{decision: APPROVED|REJECTED|PROPOSED, note}`; named user required to approve/reject |

Safety flags: `POWER_LINES, LARGE_LIMB, OVERHEAD_WORK, NEAR_STRUCTURE, STRUCTURAL_DEFECT_UNCERTAIN` (any → `requiresProfessional`).
Warning codes: `OAK_WILT_SEASON, OAK_WILT_PAINT_WOUNDS, PHOTO_BASED_ONLY, PROFESSIONAL_REQUIRED, POWER_LINES, UNREVIEWED_CUTS, MANY_CUTS`.

## System
| GET ✅ | `/system/status` | Backend up + CV service health (`NO_MODEL` today) |
|---|---|---|

## Planned (not implemented)
| Stage | Endpoints |
|---|---|
| 3 Execution | `GET /plans/{id}/execution`, `PUT /cuts/{id}/execution` `{status: COMPLETED|SKIPPED|MODIFIED, actualImageId, x, y, note}` |
| 4 Inspection | `POST /plans/{id}/inspections`, `PUT /inspections/{id}` (checklist, per-cut quality findings, result), `GET /inspections/{id}/report` (HTML/PDF) |
| 3 CV | `POST /images/{id}/detect` (async job) → `GET /assessments/{id}` findings; `POST /findings/{id}/verify` `{verdict, correctedRegion}`; `POST /findings/{id}/to-cut` |
| Auth | `/auth/*` via OIDC, `/organizations/{id}/members` |

## CV service contract (`ai-services/computer-vision`, port 8000)
`GET /health` → `{service, version, status: OK|NO_MODEL, model}`
`POST /v1/detect` multipart `image`, `species` → `{status, model, capability: NONE|PROTOTYPE|VALIDATED, findings:[{category, box{x,y,w,h}, polygon?, confidence, explanation, recommended_next_action}], message}`
