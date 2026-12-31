package com.letsagri.shared.model

import kotlinx.serialization.Serializable

/**
 * Phase 3 KMP shared models for Crop Calendar, Reminders, Weather & Dashboard aggregation.
 */
@Serializable
data class CropCalendarTemplateDto(
    val id: String,
    val cropName: String,
    val region: String,
    val season: String,
    val summaryEn: String,
    val summaryHi: String,
    val reviewedBy: String
)

@Serializable
data class CropStageActivityDto(
    val id: String,
    val growthStage: String,
    val dayOffset: Int,
    val titleEn: String,
    val titleHi: String,
    val guidanceEn: String,
    val guidanceHi: String,
    val activityType: String
)

@Serializable
data class CropCalendarViewDto(
    val template: CropCalendarTemplateDto,
    val activities: List<CropStageActivityDto>
)

@Serializable
data class FarmerReminderDto(
    val id: String? = null,
    val title: String,
    val notes: String? = null,
    val dueDate: String,
    val status: String = "PENDING"
)

@Serializable
data class WeatherAlertDto(
    val severity: String,
    val titleEn: String,
    val titleHi: String,
    val cautionNote: String
)

@Serializable
data class WeatherSummaryDto(
    val state: String,
    val district: String,
    val providerName: String,
    val dataKind: String,
    val tempCelsius: Double,
    val humidityPct: Int,
    val windKmph: Double,
    val rainProbPct: Int,
    val conditionText: String,
    val fetchedAt: String,
    val disclaimer: String,
    val alerts: List<WeatherAlertDto>
)

@Serializable
data class NotificationPreferencesDto(
    val cropReminders: Boolean = true,
    val weatherAlerts: Boolean = true,
    val marketplaceUpdates: Boolean = true,
    val communityUpdates: Boolean = false
)
