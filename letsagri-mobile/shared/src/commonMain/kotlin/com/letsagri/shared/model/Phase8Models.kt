package com.letsagri.shared.model

import kotlinx.serialization.Serializable

/**
 * Phase 8 KMP shared models for dynamic regional-language catalog & appeals.
 */
@Serializable
data class SupportedLanguageDto(
    val code: String,
    val displayName: String,
    val nativeName: String,
    val status: String,
    val coveragePct: Int,
    val fallbackCode: String
)

@Serializable
data class SubmitAppealRequest(
    val entityType: String,
    val entityId: String,
    val reason: String
)
