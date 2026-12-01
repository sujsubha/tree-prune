"""Contract tests: the stub must never claim a capability it does not have."""
from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)
PNG = (b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR\x00\x00\x00\x01\x00\x00\x00\x01\x08\x02\x00\x00\x00\x90wS\xde"
       b"\x00\x00\x00\x0cIDATx\x9cc\xf8\x0f\x00\x00\x01\x01\x00\x05\x18\xd8N\x00\x00\x00\x00IEND\xaeB`\x82")


def test_health_reports_no_model():
    body = client.get("/health").json()
    assert body["status"] == "NO_MODEL"
    assert body["model"] is None


def test_detect_returns_no_findings_and_no_capability():
    r = client.post("/v1/detect", files={"image": ("t.png", PNG, "image/png")}, data={"species": "LIVE_OAK"})
    assert r.status_code == 200
    body = r.json()
    assert body["status"] == "NO_MODEL"
    assert body["capability"] == "NONE"
    assert body["findings"] == []


def test_detect_rejects_non_images_and_other_species():
    assert client.post("/v1/detect", files={"image": ("t.txt", b"x", "text/plain")}).status_code == 400
    r = client.post("/v1/detect", files={"image": ("t.png", PNG, "image/png")}, data={"species": "PECAN"})
    assert r.status_code == 400
