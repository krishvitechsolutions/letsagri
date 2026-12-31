package com.letsagri.shared.model

import kotlinx.serialization.Serializable

/**
 * Phase 4 KMP shared models for Farmer Communities, Posts, Reactions & Moderation Reports.
 */
@Serializable
data class CommunityDto(
    val id: String,
    val name: String,
    val description: String,
    val cropOrTopic: String,
    val language: String,
    val region: String,
    val visibility: String
)

@Serializable
data class CommunityPostDto(
    val id: String,
    val communityId: String,
    val authorUserId: String,
    val body: String,
    val expertVerified: Boolean = false,
    val status: String = "ACTIVE"
)

@Serializable
data class ModerationReportRequest(
    val entityType: String,
    val entityId: String,
    val reason: String,
    val details: String? = null
)
