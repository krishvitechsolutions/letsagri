package com.letsagri.shared.api

import com.letsagri.shared.model.Article
import com.letsagri.shared.model.CreateEnquiryRequest
import com.letsagri.shared.model.CropCalendarViewDto
import com.letsagri.shared.model.FarmDto
import com.letsagri.shared.model.OtpVerifyRequest
import com.letsagri.shared.model.PageResponse
import com.letsagri.shared.model.ProductCategory
import com.letsagri.shared.model.RegisterAccountRequest
import com.letsagri.shared.model.SiteConfig
import com.letsagri.shared.model.WeatherSummaryDto
import io.ktor.client.HttpClient
import io.ktor.client.call.body
import io.ktor.client.plugins.contentnegotiation.ContentNegotiation
import io.ktor.client.request.get
import io.ktor.client.request.parameter
import io.ktor.client.request.post
import io.ktor.client.request.setBody
import io.ktor.http.ContentType
import io.ktor.http.contentType
import io.ktor.serialization.kotlinx.json.json
import kotlinx.serialization.json.Json

/**
 * Common Ktor API client shared by Android and future iOS clients.
 * Local Android Emulator uses: http://10.0.2.2:8080/api/v1
 */
class LetsAgriApiClient(
    private val baseUrl: String = "http://10.0.2.2:8080/api/v1",
    private val httpClient: HttpClient = HttpClient {
        install(ContentNegotiation) {
            json(Json {
                ignoreUnknownKeys = true
                isLenient = true
            })
        }
    }
) {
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
            contentType(ContentType.Application.Json)
            setBody(request)
        }
    }

    suspend fun fetchCropCalendarTemplates(): List<CropCalendarViewDto> =
        httpClient.get("$baseUrl/public/crop-calendar/templates").body()

    suspend fun fetchWeatherSummary(state: String, district: String): WeatherSummaryDto =
        httpClient.get("$baseUrl/weather/summary") {
            parameter("state", state)
            parameter("district", district)
        }.body()
}
