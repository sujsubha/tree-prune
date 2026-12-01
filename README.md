# TreePrune AI

AI-assisted tree pruning assessment, planning and quality inspection, starting with **Live Oak**.

**Stack:** React + TypeScript + Material UI · Java 21 / Spring Boot 3.5 (JPA, Flyway, OpenAPI) · PostgreSQL ·
Python FastAPI computer-vision service · Docker Compose · GitHub Actions.

This is the **first working version**: tree records, multi-photo upload, interactive branch
and cut-point annotation, per-cut professional review, plan approval with versioning and an
audit trail. **There is no trained AI model yet.** The CV service is a contract stub that
reports `NO_MODEL`, and the app says so in its header.

![Annotating cut points](docs/screenshots/3-annotate-pro.png)

## What works / what doesn't (yet)
| Area | Status |
|---|---|
| Tree record (tag, Live Oak, location, condition, inspector, date, notes) | ✅ Working |
| Upload several photos at once, tag by view (full tree, trunk, scaffold…) and stage (before/during/after) | ✅ Working |
| Draw branch paths, mark/drag cut points, categories with colour + shape + letter | ✅ Working |
| Reason, notes, clearance target, safety flags → "professional only" | ✅ Working |
| Professional approve/reject per cut; plan approval freezes the version; new versions; audit trail | ✅ Working |
| Basic vs Professional mode (wording, safety notice, approval controls) | ✅ Working (UI only, no accounts) |
| Live Oak oak-wilt season / wound-paint warnings | ✅ Working, content **pending arborist review** |
| Print / save plan as PDF | ✅ Browser print |
| Annotated photos saved and shown again later | ✅ Working |
| OpenAPI / Swagger UI | ✅ `http://localhost:8080/swagger-ui.html` |
| Stage 3 execution records, Stage 4 before/after inspection report | ❌ Not built (next) |
| AI detection | ❌ No model (Milestone 3). Stub service only |
| Login, roles, organisations | ❌ Not built. "Your name" is for audit fields only, not security |

## Run it

### Option A: Docker (everything)
```bash
docker compose up --build
```
Open http://localhost:3000. (API on :8080, CV stub on :8000, Postgres on :5432.)

### Option B: dev mode (hot reload)
Needs Java 21, Maven, Node 20+, Docker (for Postgres), Python 3.11+ (optional, CV stub).
```bash
docker compose up -d db                      # Postgres only
cd backend && mvn spring-boot:run            # http://localhost:8080
cd frontend && npm install && npm run dev    # http://localhost:5173 (proxies /api)
cd ai-services/computer-vision && pip install -r requirements.txt && uvicorn app.main:app --port 8000   # optional
```

### Try the workflow
1. Enter your name top-right. Create a tree, then **Add photos** (select several).
2. **Mark branches of concern / Annotate & plan cuts**: pick a category chip, use *Draw branch* (click along it, Enter) and *Mark cut point* (click). Select a mark to add a reason and safety flags. Drag to adjust.
3. Switch to **Professional**, approve or reject each cut.
4. **Review whole plan** → *Approve plan*. The version is now frozen; *Edit marks* offers a new version.

## Tests
```bash
cd backend && mvn test                         # JUnit 5 + Mockito: plan rules, guidance, labels (13 tests)
cd ai-services/computer-vision && pip install -r requirements-dev.txt && pytest   # CV contract (3 tests)
scripts/smoke-test.sh http://localhost:8080    # 19 API checks incl. safety rules (needs curl, jq, python3)
NODE_PATH=$(npm root -g) node scripts/ui-check.mjs http://localhost:3000   # browser walk-through (needs Playwright)
```
`scripts/fixtures/sample-oak-synthetic.jpg` is a drawn test image, not a real tree.

## Repository layout
```
backend/      Spring Boot 3.5 / Java 21, Flyway migrations, modules: tree, site, image, plan, guidance, audit, system
frontend/     React 18 + TypeScript + Vite + Material UI; SVG annotation canvas (components/PhotoCanvas.tsx)
ai-services/computer-vision/   FastAPI stub with the detection contract; training/classes.yaml draft
.github/workflows/ci.yml       backend tests, frontend build, pytest, API smoke test against Postgres
docs/         Milestone 1: MVP, architecture + ERD, screens, API, CV plan, assumptions, safety, backlog
scripts/      smoke-test.sh, ui-check.mjs, fixtures
```

## Docs
1. [MVP definition](docs/01-mvp.md)
2. [Architecture and ERD](docs/02-architecture.md)
3. [Frontend screens](docs/03-frontend.md)
4. [REST API](docs/04-api.md)
5. [Computer-vision plan](docs/05-cv-plan.md)
6. [Assumptions and questions](docs/06-assumptions-and-questions.md)
7. [Safety and standards](docs/07-safety-and-standards.md)
8. [Backlog](docs/08-backlog.md)
9. [AI service integration](docs/09-ai-integration.md)

Progress, completed features and known limitations: [docs/PROGRESS.md](docs/PROGRESS.md).

## Docker note
`docker compose up --build` builds every service from source. In the cloud sandbox used to develop this,
the build could not download Maven/pip packages through its proxy, so the stack was verified with
prebuilt artifacts. On a normal machine it should build as-is; please report if it doesn't.

## Known limitations
- No authentication; anyone with access to the app can approve. Do not expose it publicly.
- Coordinates follow the photo as the browser displays it (EXIF-rotated). Fine for the app; the future CV pipeline must apply EXIF orientation too.
- No zoom/pan on large photos yet; marking fine branches on a phone is fiddly.
- HEIC photos are rejected (convert to JPEG).
- Safety and oak-wilt guidance is a summary written without arborist sign-off. It warns; it never approves.
