"""HERIZON FastAPI risk service.

Endpoints:
  GET  /health
  POST /risk/assess     -> deterministic multi-signal score
  POST /anomaly/detect   -> score + feature vector (model extension point)

The Node backend calls these when AI_ENGINE_URL is configured and silently
falls back to its own mirror of the same rules otherwise.
"""

from __future__ import annotations

from typing import Any, Dict, Optional

from fastapi import FastAPI
from pydantic import BaseModel, Field

from .core import action_for_level, assess_risk, detect_anomaly

app = FastAPI(title="HERIZON AI Engine", version="1.0.0")


class RiskInput(BaseModel):
    deviationM: Optional[float] = Field(default=None)
    nearDestinationM: Optional[float] = Field(default=None)
    stationaryMin: Optional[float] = Field(default=None)
    elapsedSec: Optional[float] = Field(default=None)
    expectedDurationSec: Optional[float] = Field(default=None)
    gpsGapMin: Optional[float] = Field(default=None)
    missedCheckins: int = 0
    manualEmergency: bool = False


@app.get("/health")
def health() -> Dict[str, Any]:
    return {"status": "ok", "service": "herizon-ai-engine"}


@app.post("/risk/assess")
def risk_assess(payload: RiskInput) -> Dict[str, Any]:
    result = assess_risk(payload.model_dump())
    result["action"] = action_for_level(result["level"])
    return result


@app.post("/anomaly/detect")
def anomaly_detect(payload: RiskInput) -> Dict[str, Any]:
    return detect_anomaly(payload.model_dump())
