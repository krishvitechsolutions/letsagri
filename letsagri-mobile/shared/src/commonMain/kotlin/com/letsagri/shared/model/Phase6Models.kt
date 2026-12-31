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
