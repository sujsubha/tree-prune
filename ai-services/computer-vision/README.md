# CV service

Python/FastAPI service that will host the computer-vision models. It is a separate
process so models can change without redeploying the Spring Boot app.

**Current status: contract stub, no model.** `/v1/detect` returns `status: NO_MODEL` and
an empty findings list. The backend reports this in `/api/system/status`, and the UI
shows "AI detection: no model yet".

```bash
python -m venv .venv && . .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
curl localhost:8000/health
```

Plan for Milestone 3 (dataset, classes, YOLOv8 baseline, evaluation): see
[`../../docs/05-cv-plan.md`](../docs/05-cv-plan.md) and [`training/classes.yaml`](training/classes.yaml).
