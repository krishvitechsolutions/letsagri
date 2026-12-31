package com.letsagri.shared.model

import kotlinx.serialization.Serializable

/**
 * Phase 5 KMP shared models for Marketplace Listings & Direct Buyer-Seller Enquiries.
 * Initial launch model: NO checkout, payment collection, or delivery promises.
 */
@Serializable
data class MarketplaceListingDto(
    val id: String,
    val sellerName: String,
    val sellerType: String,
    val categorySlug: String,
    val titleEn: String,
    val titleHi: String,
    val varietyOrSpec: String? = null,
    val description: String,
    val quantity: Double,
    val unit: String,
    val expectedPriceInr: Double,
    val season: String,
    val state: String,
    val district: String,
    val status: String
)

@Serializable
data class DirectListingEnquiryRequest(
    val listingId: String,
    val buyerName: String,
    val buyerContact: String,
    val quantityRequested: Double? = null,
    val message: String
)
