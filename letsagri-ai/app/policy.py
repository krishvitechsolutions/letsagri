"""Agronomic safety-policy gating for LetsAgri Phase 6 crop-scan results."""

from dataclasses import dataclass
from typing import Literal

RouteDecision = Literal[
    "PRELIMINARY_OBSERVATION",
    "REQUEST_BETTER_PHOTO",
    "UNSUPPORTED_CROP",
    "ESCALATE_TO_EXPERT",
]


@dataclass(frozen=True)
class ScanPolicyInput:
    crop_supported: bool
    image_quality_ok: bool
    confidence: float
    min_confidence_threshold: float
    high_risk_issue: bool = False


@dataclass(frozen=True)
class ScanPolicyResult:
    decision: RouteDecision
    disclaimer_key: str
    allow_dosage_guidance: bool = False


def evaluate_scan_policy(data: ScanPolicyInput) -> ScanPolicyResult:
    """Never emit blanket dosages or fabricated certainty."""
    if not data.image_quality_ok:
        return ScanPolicyResult(
            decision="REQUEST_BETTER_PHOTO",
            disclaimer_key="scan.policy.poor_image",
        )
    if not data.crop_supported:
        return ScanPolicyResult(
            decision="UNSUPPORTED_CROP",
            disclaimer_key="scan.policy.unsupported_crop",
        )
    if data.high_risk_issue or data.confidence < data.min_confidence_threshold:
        return ScanPolicyResult(
            decision="ESCALATE_TO_EXPERT",
            disclaimer_key="scan.policy.expert_recommended",
        )
    return ScanPolicyResult(
        decision="PRELIMINARY_OBSERVATION",
        disclaimer_key="scan.policy.preliminary_only",
    )
