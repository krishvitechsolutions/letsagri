package com.letsagri.shared.model

import kotlinx.serialization.Serializable

/**
 * Phase 2 KMP shared models for Identity, Consents, Verification, Farmer/Farm & Business Profiles.
 */
@Serializable
enum class AccountType { FARMER, BUSINESS, EXPERT }

@Serializable
enum class VerificationStatus { PENDING, APPROVED, REJECTED, CHANGES_REQUESTED, EXPIRED }

@Serializable
data class RegisterAccountRequest(
    val fullName: String,
    val phoneOrEmail: String,
    val preferredLocale: String = "en",
    val accountType: AccountType = AccountType.FARMER,
    val termsAccepted: Boolean,
    val locationConsent: Boolean,
    val notificationsConsent: Boolean,
    val aiTrainingOptIn: Boolean = false,
    val sourceChannel: String = "ANDROID"
)

@Serializable
data class OtpVerifyRequest(
    val destination: String,
    val purpose: String = "REGISTER",
    val code: String
)

@Serializable
data class FarmerProfileDto(
    val id: String? = null,
    val userId: String,
    val state: String,
    val district: String,
    val villageOrTown: String? = null,
    val profileVisibility: String = "PRIVATE"
)

@Serializable
data class FarmDto(
    val id: String? = null,
    val farmerProfileId: String,
    val farmName: String,
    val totalAreaAcres: Double,
    val soilType: String? = null,
    val irrigationType: String? = null
)

@Serializable
data class FarmPlotDto(
    val id: String? = null,
    val farmId: String,
    val plotName: String,
    val areaAcres: Double,
    val cropName: String? = null,
    val cropVariety: String? = null,
    val growthStage: String? = null
)
