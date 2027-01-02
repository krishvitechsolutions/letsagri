package com.letsagri.shared.api

import com.letsagri.shared.model.Article
import com.letsagri.shared.model.CommunityDto
import com.letsagri.shared.model.CommunityPostDto
import com.letsagri.shared.model.CreateCropScanRequest
import com.letsagri.shared.model.CreateEnquiryRequest
import com.letsagri.shared.model.CropCalendarViewDto
import com.letsagri.shared.model.DirectListingEnquiryRequest
import com.letsagri.shared.model.ExpertProfileDto
import com.letsagri.shared.model.FarmDto
import com.letsagri.shared.model.MarketplaceListingDto
import com.letsagri.shared.model.ModerationReportRequest
import com.letsagri.shared.model.OtpVerifyRequest
import com.letsagri.shared.model.PageResponse
import com.letsagri.shared.model.ProductCategory
import com.letsagri.shared.model.RegisterAccountRequest
import com.letsagri.shared.model.SiteConfig
import com.letsagri.shared.model.SubmitAppealRequest
import com.letsagri.shared.model.SupportedLanguageDto
import com.letsagri.shared.model.TrainingSessionDto
import com.letsagri.shared.model.WeatherSummaryDto
import io.ktor.client.HttpClient
import io.ktor.client.call.body
import io.ktor.client.plugins.contentnegotiation.ContentNegotiation
import io.ktor.client.request.HttpRequestBuilder
import io.ktor.client.request.get
import io.ktor.client.request.header
import io.ktor.client.request.parameter
import io.ktor.client.request.post
import io.ktor.client.request.setBody
import io.ktor.http.ContentType
import io.ktor.http.HttpHeaders
import io.ktor.http.contentType
import io.ktor.serialization.kotlinx.json.json
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonObject

/**
 * Common Ktor API client shared by Android and future iOS clients (Phases 1–8).
 * Local Android Emulator uses: http://10.0.2.2:8080/api/v1
 */
class LetsAgriApiClient(
    private val baseUrl: String = "http://10.0.2.2:8080/api/v1",
    private val accessTokenProvider: () -> String? = { null },
    private val httpClient: HttpClient = HttpClient {
        install(ContentNegotiation) {
            json(Json {
                ignoreUnknownKeys = true
                isLenient = true
            })
        }
    }
) {
    private fun HttpRequestBuilder.attachAuthIfPresent() {
        accessTokenProvider()?.takeIf { it.isNotBlank() }?.let { token ->
            header(HttpHeaders.Authorization, "Bearer $token")
        }
    }

    // Phase 1: Public CMS & Enquiries
    suspend fun fetchSiteConfig(): SiteConfig =
        httpClient.get("$baseUrl/public/site-config").body()

    suspend fun fetchCategories(): List<ProductCategory> =
        httpClient.get("$baseUrl/public/categories").body()

    suspend fun fetchArticles(locale: String = "en", page: Int = 0, size: Int = 20): PageResponse<Article> =
        httpClient.get("$baseUrl/public/articles") {
            parameter("locale", locale)
            parameter("page", page)
            parameter("size", size)
        }.body()

    suspend fun submitEnquiry(request: CreateEnquiryRequest) {
        httpClient.post("$baseUrl/public/enquiries") {
            contentType(ContentType.Application.Json)
            setBody(request)
        }
    }

    // Phase 2: Identity & Farms
    suspend fun registerAccount(request: RegisterAccountRequest) {
        httpClient.post("$baseUrl/auth/register") {
            contentType(ContentType.Application.Json)
            setBody(request)
        }
    }

    suspend fun verifyOtp(request: OtpVerifyRequest) {
        httpClient.post("$baseUrl/auth/otp/verify") {
            contentType(ContentType.Application.Json)
            setBody(request)
        }
    }

    suspend fun createFarm(request: FarmDto) {
        httpClient.post("$baseUrl/farms") {
            attachAuthIfPresent()
            contentType(ContentType.Application.Json)
            setBody(request)
        }
    }

    // Phase 3: Crop Calendar & Weather
    suspend fun fetchCropCalendarTemplates(): List<CropCalendarViewDto> =
        httpClient.get("$baseUrl/public/crop-calendar/templates").body()

    suspend fun fetchWeatherSummary(state: String, district: String): WeatherSummaryDto =
        httpClient.get("$baseUrl/weather/summary") {
            parameter("state", state)
            parameter("district", district)
        }.body()

    // Phase 4: Communities & Moderation
    suspend fun fetchPublicCommunities(): List<CommunityDto> =
        httpClient.get("$baseUrl/public/communities").body()

    suspend fun fetchCommunityPosts(communityId: String): List<CommunityPostDto> =
        httpClient.get("$baseUrl/communities/$communityId/posts") {
            attachAuthIfPresent()
        }.body()

    suspend fun submitModerationReport(request: ModerationReportRequest) {
        httpClient.post("$baseUrl/moderation/reports") {
            attachAuthIfPresent()
            contentType(ContentType.Application.Json)
            setBody(request)
        }
    }

    // Phase 5: Marketplace (Listings & Direct Enquiries Only)
    suspend fun fetchMarketplaceListings(
        category: String? = null,
        state: String? = null,
        query: String? = null
    ): List<MarketplaceListingDto> =
        httpClient.get("$baseUrl/public/marketplace/listings") {
            category?.let { parameter("category", it) }
            state?.let { parameter("state", it) }
            query?.let { parameter("q", it) }
        }.body()

    suspend fun submitListingEnquiry(request: DirectListingEnquiryRequest) {
        httpClient.post("$baseUrl/marketplace/enquiries") {
            attachAuthIfPresent()
            contentType(ContentType.Application.Json)
            setBody(request)
        }
    }

    // Phase 6: AI Crop Scan Pilot (Safety-Gated, No Blanket Dosages)
    suspend fun createCropScan(request: CreateCropScanRequest) {
        httpClient.post("$baseUrl/crop-scans") {
            attachAuthIfPresent()
            contentType(ContentType.Application.Json)
            setBody(request)
        }
    }

    suspend fun fetchCropScanDetail(scanId: String): JsonObject =
        httpClient.get("$baseUrl/crop-scans/$scanId") {
            attachAuthIfPresent()
        }.body()

    // Phase 7: Verified Experts & Training
    suspend fun fetchApprovedExperts(): List<ExpertProfileDto> =
        httpClient.get("$baseUrl/public/experts").body()

    suspend fun fetchTrainingSessions(): List<TrainingSessionDto> =
        httpClient.get("$baseUrl/public/training").body()

    suspend fun registerForTraining(sessionId: String) {
        httpClient.post("$baseUrl/training/$sessionId/register") {
            attachAuthIfPresent()
        }
    }

    // Phase 8: Regional Languages & Appeals
    suspend fun fetchSupportedLanguages(): List<SupportedLanguageDto> =
        httpClient.get("$baseUrl/public/languages").body()

    suspend fun submitAppeal(request: SubmitAppealRequest) {
        httpClient.post("$baseUrl/appeals") {
            attachAuthIfPresent()
            contentType(ContentType.Application.Json)
            setBody(request)
        }
    }
}
