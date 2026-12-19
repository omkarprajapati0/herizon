import os
import sys
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

from app.core import (  # noqa: E402
    THRESHOLDS,
    action_for_level,
    assess_risk,
    detect_anomaly,
)


class RiskEngineTests(unittest.TestCase):
    def test_minor_traffic_deviation_is_low(self):
        r = assess_risk(
            {
                "deviationM": THRESHOLDS["deviation"]["minor_m"],
                "nearDestinationM": 4000,
                "stationaryMin": 1,
                "elapsedSec": 600,
                "expectedDurationSec": 1500,
                "gpsGapMin": 0,
                "missedCheckins": 0,
                "manualEmergency": False,
            }
        )
        self.assertEqual(r["level"], "low")
        self.assertEqual(r["signals"], [])

    def test_significant_deviation_is_medium_with_explanation(self):
        r = assess_risk(
            {
                "deviationM": 700,
                "nearDestinationM": 4000,
                "stationaryMin": 0,
                "elapsedSec": 600,
                "expectedDurationSec": 1500,
                "gpsGapMin": 0,
                "missedCheckins": 0,
                "manualEmergency": False,
            }
        )
        self.assertEqual(r["level"], "medium")
        self.assertTrue(any(s["signal"] == "route_deviation" for s in r["signals"]))
        self.assertTrue(action_for_level("medium")["promptVerification"])

    def test_stacked_signals_escalate(self):
        r = assess_risk(
            {
                "deviationM": 900,
                "nearDestinationM": 8000,
                "stationaryMin": THRESHOLDS["stop"]["prolonged_min"],
                "elapsedSec": 3600,
                "expectedDurationSec": 1500,
                "gpsGapMin": THRESHOLDS["gps"]["gap_critical_min"],
                "missedCheckins": 2,
                "manualEmergency": False,
            }
        )
        self.assertGreaterEqual(r["score"], 60)
        names = {s["signal"] for s in r["signals"]}
        self.assertIn("route_deviation", names)
        self.assertIn("unexpected_stop", names)
        self.assertIn("gps_interruption", names)
        self.assertIn("missed_checkin", names)

    def test_manual_emergency_forces_critical(self):
        r = assess_risk({"deviationM": 0, "manualEmergency": True})
        self.assertEqual(r["score"], 100)
        self.assertEqual(r["level"], "critical")
        self.assertEqual(action_for_level("critical")["action"], "escalate_emergency")

    def test_destination_proximity_damps_deviation(self):
        base = {
            "deviationM": 700,
            "stationaryMin": 0,
            "elapsedSec": 600,
            "expectedDurationSec": 1500,
            "gpsGapMin": 0,
            "missedCheckins": 0,
            "manualEmergency": False,
        }
        far = assess_risk({**base, "nearDestinationM": 5000})
        near = assess_risk(
            {**base, "nearDestinationM": THRESHOLDS["duration"]["near_destination_m"]}
        )
        self.assertLess(near["score"], far["score"])

    def test_scores_are_bounded(self):
        r = assess_risk(
            {
                "deviationM": 5000,
                "stationaryMin": 60,
                "elapsedSec": 7200,
                "expectedDurationSec": 600,
                "gpsGapMin": 30,
                "missedCheckins": 9,
                "manualEmergency": False,
            }
        )
        self.assertLessEqual(r["score"], 100)
        self.assertGreaterEqual(r["score"], 0)

    def test_anomaly_endpoint_contract(self):
        r = detect_anomaly({"deviationM": 700, "elapsedSec": 600, "expectedDurationSec": 1500})
        self.assertEqual(r["engine"], "deterministic-rules")
        self.assertIn("features", r)
        self.assertIn("action", r)
        self.assertEqual(r["features"]["deviation_m"], 700)

    def test_missing_inputs_do_not_crash(self):
        r = assess_risk({})
        self.assertEqual(r["score"], 0)
        self.assertEqual(r["level"], "low")


if __name__ == "__main__":
    unittest.main()
