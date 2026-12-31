package com.letsagri.shared.model

import kotlinx.serialization.Serializable

/**
 * Shared API models mirroring docs/api/openapi-v1.yaml so web and mobile
 * consume one consistent backend contract (API-first, zero hardcoded branding).
 */
@Serializable
data class SiteConfig(
    val brandName: String,
    val taglineEn: String,
    val taglineHi: String,
    val supportEmail: String,
    val supportPhone: String,
    val headquarters: String,
    val ratingText: String,
    val userCountText: String,
    val supportedLocales: List<String>,
    val marketplaceMode: String,
    val updatedAt: String
)

@Serializable
data class ProductCategory(
    val id: String,
    val slug: String,
    val nameEn: String,
    val nameHi: String,
    val requiresApproval: Boolean,
    val displayOrder: Int,
    val active: Boolean
)

@Serializable
data class Article(
    val id: String,
    val slug: String,
    val locale: String,
    val category: String,
    val title: String,
    val summary: String,
    val body: String,
    val sourceReference: String? = null,
    val reviewedBy: String? = null,
    val status: String
)

@Serializable
data class PageResponse<T>(
    val items: List<T>,
    val page: Int,
    val size: Int,
    val totalElements: Long,
    val totalPages: Int
)

enum class EnquiryType { FARMER, BUSINESS, BUYER, EXPERT, PARTNER, GENERAL }

@Serializable
data class CreateEnquiryRequest(
    val fullName: String,
    val phoneOrEmail: String,
    val state: String? = null,
    val enquiryType: EnquiryType,
    val message: String
)

/**
 * Phase 6 crop-scan observation model — strictly preliminary, never emits
 * blanket pesticide/fertiliser dosages.
 */
@Serializable
data class PreliminaryScanObservation(
    val crop: String,
    val issueLabel: String,
    val confidencePercent: Int,
    val expertEscalationRecommended: Boolean,
    val modelVersion: String,
    val disclaimer: String
)
