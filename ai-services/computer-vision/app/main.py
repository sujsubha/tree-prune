"""TreePrune CV service.

STATUS: contract stub. No model is trained or loaded yet (Milestone 3).
/v1/detect accepts an image and returns an empty findings list with status NO_MODEL,
so the backend and frontend can be wired against the real contract today.
Nothing here performs detection; do not present its output as analysis.
"""
from __future__ import annotations

import os
from typing import Literal

from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from pydantic import BaseModel, Field

SERVICE_VERSION = "0.1.0"
MODEL_PATH = os.getenv("MODEL_PATH")  # e.g. /models/liveoak-yolov8n-v0.pt once one exists

app = FastAPI(title="TreePrune CV service", version=SERVICE_VERSION)

Category = Literal["DEADWOOD", "CROSSING_RUBBING", "LOW_CLEARANCE", "OTHER"]


class Box(BaseModel):
    """Normalised 0..1 box: x, y = top-left corner."""
    x: float = Field(ge=0, le=1)
    y: float = Field(ge=0, le=1)
    w: float = Field(ge=0, le=1)
    h: float = Field(ge=0, le=1)


class Finding(BaseModel):
    category: Category
    box: Box
    polygon: list[tuple[float, float]] | None = None  # optional segmentation outline, normalised
    confidence: float = Field(ge=0, le=1)
    explanation: str
    recommended_next_action: str


class DetectResponse(BaseModel):
    status: Literal["OK", "NO_MODEL"]
    model: str | None
    capability: Literal["NONE", "PROTOTYPE", "VALIDATED"]
    findings: list[Finding]
    message: str


class Health(BaseModel):
    service: str
    version: str
    status: Literal["OK", "NO_MODEL"]
    model: str | None


@app.get("/health", response_model=Health)
def health() -> Health:
    return Health(service="treeprune-cv", version=SERVICE_VERSION, status="NO_MODEL", model=None)


@app.post("/v1/detect", response_model=DetectResponse)
async def detect(image: UploadFile = File(...), species: str = Form("LIVE_OAK")) -> DetectResponse:
    if image.content_type not in {"image/jpeg", "image/png", "image/webp"}:
        raise HTTPException(status_code=400, detail="Upload a JPEG, PNG or WebP image")
    if species != "LIVE_OAK":
        raise HTTPException(status_code=400, detail=f"Species not supported: {species}")
    await image.read()  # accepted and discarded; no model yet
    return DetectResponse(
        status="NO_MODEL",
        model=None,
        capability="NONE",
        findings=[],
        message="No detection model is loaded. Mark branches and cuts manually.",
    )
