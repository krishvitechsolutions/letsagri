package com.letsagri.cropscan;

import org.springframework.stereotype.Service;

import java.util.Set;
import java.util.UUID;

/**
 * Mirrors letsagri-ai/app/policy.py on the backend API boundary.
 * Never fabricates certainty or issues blanket pesticide/fertiliser dosages.
 */
@Service
public class CropScanPolicyEngine {

    public static final String MODEL_VERSION = "pilot-v0.1.0";
    public static final String POLICY_VERSION = "safety-v1.0";
    public static final Set<String> PILOT_CROPS = Set.of("wheat", "rice", "cotton", "tomato");
    public static final int MIN_CONFIDENCE_PCT = 78;

    public AiScanResult evaluate(UUID scanCaseId, String cropName, boolean imageQualityOk, int confidencePct, String rawLabel, boolean highRisk) {
        if (!imageQualityOk) {
            return new AiScanResult(
                scanCaseId, MODEL_VERSION, POLICY_VERSION,
                AiScanResult.Decision.REQUEST_BETTER_PHOTO,
                "Image quality insufficient",
                0,
                "Lighting or blur prevented reliable screening.",
                "Retake photos in natural daylight: close leaf view, whole plant, and wider field frame."
            );
        }

        if (cropName == null || !PILOT_CROPS.contains(cropName.trim().toLowerCase())) {
            return new AiScanResult(
                scanCaseId, MODEL_VERSION, POLICY_VERSION,
                AiScanResult.Decision.UNSUPPORTED_CROP,
                "Crop outside validated pilot scope",
                0,
                "Pilot covers wheat, rice, cotton, and selected vegetables (tomato) only.",
                "Request verified agronomist review instead of relying on automated screening."
            );
        }

        String label = (rawLabel == null || rawLabel.isBlank()) ? "Possible visual leaf stress" : rawLabel.trim();
        if (highRisk || confidencePct < MIN_CONFIDENCE_PCT) {
            return new AiScanResult(
                scanCaseId, MODEL_VERSION, POLICY_VERSION,
                AiScanResult.Decision.ESCALATE_TO_EXPERT,
                label,
                confidencePct,
                "Preliminary confidence (" + confidencePct + "%) is below pilot threshold or flagged high-risk.",
                "Escalate this case to a verified agronomist. Do not apply unverified chemical dosages."
            );
        }

        return new AiScanResult(
            scanCaseId, MODEL_VERSION, POLICY_VERSION,
            AiScanResult.Decision.PRELIMINARY_OBSERVATION,
            label,
            confidencePct,
            "Preliminary AI observation only — not a guaranteed diagnosis.",
            "Monitor nearby plants, gather field context, and consult a qualified agronomist before any treatment. No blanket dosages are provided."
        );
    }
}
