package com.letsagri.shared.model

import kotlinx.serialization.Serializable

/**
 * Phase 7 KMP shared models for Verified Experts, Advisory Questions & Training Sessions.
 */
@Serializable
data class ExpertProfileDto(
    val id: String,
    val fullName: String,
    val qualification: String,
    val specialization: String,
    val regions: String,
    val languages: String,
    val responseSlaHours: Int,
    val verificationStatus: String
)

@Serializable
data class TrainingSessionDto(
    val id: String,
    val titleEn: String,
    val titleHi: String,
    val topic: String,
    val mode: String,
    val sessionDate: String,
    val language: String,
    val hostName: String,
    val sponsorshipDisclosed: Boolean = false
)
