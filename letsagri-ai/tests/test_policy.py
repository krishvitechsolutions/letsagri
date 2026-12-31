"""Unit tests verifying LetsAgri AI safety policy never emits blanket dosages."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.policy import ScanPolicyInput, evaluate_scan_policy  # noqa: E402


def test_poor_image_requests_retake():
    res = evaluate_scan_policy(ScanPolicyInput(True, False, 0.95, 0.78, False))
    assert res.decision == "REQUEST_BETTER_PHOTO"
    assert res.allow_dosage_guidance is False


def test_unsupported_crop_rejected():
    res = evaluate_scan_policy(ScanPolicyInput(False, True, 0.99, 0.78, False))
    assert res.decision == "UNSUPPORTED_CROP"
    assert res.allow_dosage_guidance is False


def test_low_confidence_escalates():
    res = evaluate_scan_policy(ScanPolicyInput(True, True, 0.62, 0.80, False))
    assert res.decision == "ESCALATE_TO_EXPERT"
    assert res.allow_dosage_guidance is False


def test_high_confidence_still_preliminary_and_no_dosage():
    res = evaluate_scan_policy(ScanPolicyInput(True, True, 0.91, 0.80, False))
    assert res.decision == "PRELIMINARY_OBSERVATION"
    assert res.allow_dosage_guidance is False


if __name__ == "__main__":
    test_poor_image_requests_retake()
    test_unsupported_crop_rejected()
    test_low_confidence_escalates()
    test_high_confidence_still_preliminary_and_no_dosage()
    print("All AI safety policy checks passed.")
