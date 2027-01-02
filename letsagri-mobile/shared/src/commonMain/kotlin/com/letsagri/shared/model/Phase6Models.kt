package com.letsagri.shared.model

import kotlinx.serialization.Serializable

/**
 * Phase 6 KMP shared models for AI Crop Scan Pilot & Expert Escalation.
 * Invariant: allowDosageGuidance is always false.
 */
@Serializable
data class CreateCropScanRequest(
    val farmPlotId: String? = null,
    val cropName: String,
    val variety: String? = null,
    val growthStage: String? = null,
    val state: String? = null,
    val district: String? = null,
    val symptomsNote: String? = null,
    val trainingConsentGranted: Boolean = false
)

@Serializable
data class AiScanResultDto(
    val id: String,
    val scanCaseId: String,
    val modelVersion: String,
    val policyVersion: String,
    val decision: String,
    val candidateIssue: String,
    val confidencePct: Int,
    val uncertaintyNote: String,
    val safeNextSteps: String,
    val allowDosageGuidance: Boolean = false
)

enum class PilotCrop(val key: String, val labelEn: String, val labelHi: String) {
    WHEAT("wheat", "Wheat", "गेहूं"),
    RICE("rice", "Rice", "धान"),
    COTTON("cotton", "Cotton", "कपास"),
    TOMATO("tomato", "Tomato", "टमाटर")
}

enum class CaptureSlot(val titleEn: String, val titleHi: String, val tipEn: String, val tipHi: String) {
    LEAF_CLOSEUP(
        "1. Affected leaf close-up",
        "1. प्रभावित पत्ती की करीबी फ़ोटो",
        "Sharp front & back photo in natural daylight",
        "प्राकृतिक रोशनी में पत्ती की स्पष्ट फ़ोटो लें"
    ),
    WHOLE_PLANT(
        "2. Whole plant view",
        "2. पूरे पौधे का दृश्य",
        "Step back to show overall canopy & posture",
        "पौधे की ऊंचाई और पत्तियों की स्थिति दिखाएं"
    ),
    WIDER_PLOT(
        "3. Wider plot view",
        "3. आसपास के खेत का दृश्य",
        "Show nearby plants to judge symptom spread",
        "लक्षणों का फैलाव समझने के लिए आसपास के पौधे दिखाएं"
    )
}

@Serializable
data class ScanHistoryEntry(
    val id: String,
    val cropLabel: String,
    val growthStage: String,
    val decision: String,
    val candidateIssue: String,
    val confidencePct: Int,
    val escalatedToExpert: Boolean = false
)
