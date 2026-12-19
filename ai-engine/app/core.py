"""HERIZON deterministic multi-signal risk core.

Mirrors backend/src/services/riskEngine.js so the Node backend and this
service always agree on scores and levels. Pure Python, no framework imports,
so it is directly unit-testable and embeddable.

This is an explainable heuristic early-warning score. It is NOT a claim that a
crime is or is not occurring; every contribution is returned so screens and
guardians can see exactly which signals produced the level.
"""

from __future__ import annotations

import os
from typing import Any, Dict, List, Optional

THRESHOLDS: Dict[str, Any] = {
    "deviation": {
        "ignore_below_m": 150,
        "minor_m": 300,
        "significant_m": float(os.environ.get("AI_RISK_DEVIATION_M", 550)),
        "critical_m": 1200,
    },
    "stop": {
        "unexpected_after_min": float(os.environ.get("AI_RISK_STOP_MINUTES", 5)),
        "prolonged_min": 15,
    },
    "duration": {
        "overdue_factor": float(os.environ.get("AI_RISK_OVERDUE_FACTOR", 1.4)),
        "severely_overdue_factor": 2.0,
        "near_destination_m": 300,
    },
    "gps": {"gap_warn_min": 2, "gap_critical_min": 5},
    "weights": {
        "deviation_minor": 8,
        "deviation_significant": 32,
        "deviation_critical": 40,
        "unexpected_stop": 16,
        "prolonged_stop": 26,
        "duration_overdue": 12,
        "duration_severely": 22,
        "gps_gap": 12,
        "gps_gap_critical": 20,
        "missed_checkin_each": 12,
        "missed_checkin_cap": 24,
        "manual_emergency": 100,
        "multi_signal_bonus": 10,
    },
}


def risk_level_for(score: int) -> str:
    if score >= 80:
        return "critical"
    if score >= 60:
        return "high"
    if score >= 30:
        return "medium"
    return "low"


def _num(value: Any) -> Optional[float]:
    if value is None:
        return None
    try:
        f = float(value)
    except (TypeError, ValueError):
        return None
    return f if f == f else None  # NaN guard


def assess_risk(inputs: Dict[str, Any]) -> Dict[str, Any]:
    """Compute {score, level, signals[]} from monitoring inputs."""
    t = THRESHOLDS
    w = t["weights"]
    signals: List[Dict[str, Any]] = []
    score = 0

    near_destination_m = _num(inputs.get("nearDestinationM"))
    near_destination = (
        near_destination_m is not None
        and near_destination_m <= t["duration"]["near_destination_m"]
    )

    deviation_m = _num(inputs.get("deviationM"))
    if deviation_m is not None and deviation_m >= t["deviation"]["significant_m"]:
        if deviation_m >= t["deviation"]["critical_m"]:
            contribution = w["deviation_critical"]
        else:
            contribution = w["deviation_significant"]
        if near_destination:
            contribution = int(round(contribution / 2))
        score += contribution
        signals.append(
            {
                "signal": "route_deviation",
                "detail": f"{round(deviation_m)} m off the planned route",
                "contribution": contribution,
            }
        )

    stop_min = _num(inputs.get("stationaryMin")) or 0.0
    if stop_min >= t["stop"]["prolonged_min"]:
        score += w["prolonged_stop"]
        signals.append(
            {
                "signal": "unexpected_stop",
                "detail": f"stationary for {round(stop_min)} min",
                "contribution": w["prolonged_stop"],
            }
        )
    elif stop_min >= t["stop"]["unexpected_after_min"] and not near_destination:
        score += w["unexpected_stop"]
        signals.append(
            {
                "signal": "unexpected_stop",
                "detail": f"stationary for {round(stop_min)} min",
                "contribution": w["unexpected_stop"],
            }
        )

    elapsed = _num(inputs.get("elapsedSec"))
    expected = _num(inputs.get("expectedDurationSec"))
    if elapsed and expected:
        ratio = elapsed / expected
        if ratio >= t["duration"]["severely_overdue_factor"]:
            score += w["duration_severely"]
            signals.append(
                {
                    "signal": "duration_overdue",
                    "detail": f"{ratio:.1f}x expected duration",
                    "contribution": w["duration_severely"],
                }
            )
        elif ratio >= t["duration"]["overdue_factor"]:
            score += w["duration_overdue"]
            signals.append(
                {
                    "signal": "duration_overdue",
                    "detail": f"{ratio:.1f}x expected duration",
                    "contribution": w["duration_overdue"],
                }
            )

    gap = _num(inputs.get("gpsGapMin"))
    if gap is not None and gap >= t["gps"]["gap_critical_min"]:
        score += w["gps_gap_critical"]
        signals.append(
            {
                "signal": "gps_interruption",
                "detail": f"no accepted fix for {round(gap)} min",
                "contribution": w["gps_gap_critical"],
            }
        )
    elif gap is not None and gap >= t["gps"]["gap_warn_min"]:
        score += w["gps_gap"]
        signals.append(
            {
                "signal": "gps_interruption",
                "detail": f"no accepted fix for {round(gap)} min",
                "contribution": w["gps_gap"],
            }
        )

    missed = int(inputs.get("missedCheckins") or 0)
    if missed > 0:
        contribution = min(w["missed_checkin_cap"], missed * w["missed_checkin_each"])
        score += contribution
        signals.append(
            {
                "signal": "missed_checkin",
                "detail": f"{missed} unanswered safety verification(s)",
                "contribution": contribution,
            }
        )

    if inputs.get("manualEmergency"):
        return {
            "score": 100,
            "level": "critical",
            "signals": [
                {
                    "signal": "manual_emergency",
                    "detail": "passenger activated emergency",
                    "contribution": w["manual_emergency"],
                }
            ],
        }

    if len(signals) >= 3:
        score += w["multi_signal_bonus"]
        signals.append(
            {
                "signal": "multi_signal",
                "detail": f"{len(signals)} concurrent risk signals",
                "contribution": w["multi_signal_bonus"],
            }
        )

    score = max(0, min(100, int(round(score))))
    return {"score": score, "level": risk_level_for(score), "signals": signals}


def action_for_level(level: str) -> Dict[str, Any]:
    return {
        "low": {"action": "continue_monitoring", "promptVerification": False, "escalate": False},
        "medium": {"action": "prompt_verification", "promptVerification": True, "escalate": False},
        "high": {"action": "escalate_verification", "promptVerification": True, "escalate": False},
        "critical": {"action": "escalate_emergency", "promptVerification": True, "escalate": True},
    }.get(level, {"action": "continue_monitoring", "promptVerification": False, "escalate": False})


# ---- Anomaly detection extension point -------------------------------------
# The deterministic engine above is the shipped behaviour. The hooks below are
# where a trained anomaly model (e.g. isolation forest over per-journey
# features) can be integrated later without touching the contract.


def journey_features(inputs: Dict[str, Any]) -> Dict[str, Optional[float]]:
    """Feature vector extraction for future anomaly models."""
    return {
        "deviation_m": _num(inputs.get("deviationM")),
        "stationary_min": _num(inputs.get("stationaryMin")),
        "duration_ratio": (
            (_num(inputs.get("elapsedSec")) or 0) / (_num(inputs.get("expectedDurationSec")) or 1)
            if inputs.get("expectedDurationSec")
            else None
        ),
        "gps_gap_min": _num(inputs.get("gpsGapMin")),
        "missed_checkins": float(inputs.get("missedCheckins") or 0),
    }


def detect_anomaly(inputs: Dict[str, Any]) -> Dict[str, Any]:
    """Return assessment plus feature vector.

    Today the anomaly verdict is derived from the deterministic engine and is
    explicitly labelled as such. A model-backed verdict plugs in here later.
    """
    assessment = assess_risk(inputs)
    return {
        **assessment,
        "engine": "deterministic-rules",
        "action": action_for_level(assessment["level"]),
        "features": journey_features(inputs),
    }
