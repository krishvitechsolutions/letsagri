package com.letsagri.adapters;

import com.letsagri.identity.OtpDeliveryAdapter;
import com.letsagri.shared.StorageUploadService;
import com.letsagri.weather.WeatherProviderAdapter;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;

import static org.junit.jupiter.api.Assertions.*;

class ProductionAdaptersUnitTest {

    @Test
    void storageServiceBlocksUnsafeExtensionsAndSanitizesTraversal() {
        String key = StorageUploadService.buildSafeObjectKey("crop-scans", "user-123", "../../evil path/leaf.jpg");
        assertTrue(key.startsWith("crop-scans/user-123/"));
        assertFalse(key.contains(".."));
        assertTrue(key.endsWith("leaf.jpg"));

        assertThrows(IllegalArgumentException.class, () ->
            StorageUploadService.buildSafeObjectKey("business-docs", "u1", "malware.exe"));
        assertThrows(IllegalArgumentException.class, () ->
            StorageUploadService.buildSafeObjectKey("business-docs", "u1", "script.sh"));

        var gcs = new StorageUploadService.GcsStorageUploadService("letsagri-prod-private");
        var spec = gcs.createUploadTarget("business-docs", "u1", "gst-cert.pdf");
        assertEquals("PRIVATE_ONLY", spec.bucketPolicy());
        assertEquals("PUT", spec.uploadMethod());
        assertTrue(spec.uploadUrl().startsWith("https://storage.googleapis.com/letsagri-prod-private/"));
    }

    @Test
    void weatherCautionAlertsTriggerOnHeatWindAndHumidity() {
        var heatWind = WeatherProviderAdapter.buildCautiousAlerts(new BigDecimal("40.0"), new BigDecimal("28.5"), 40);
        assertEquals(2, heatWind.size());
        assertTrue(heatWind.stream().allMatch(a -> "CAUTION".equals(a.severity())));

        var humid = WeatherProviderAdapter.buildCautiousAlerts(new BigDecimal("28.0"), new BigDecimal("10.0"), 90);
        assertTrue(humid.stream().anyMatch(a -> a.titleEn().contains("High humidity")));

        var mild = WeatherProviderAdapter.buildCautiousAlerts(new BigDecimal("26.0"), new BigDecimal("10.0"), 55);
        assertEquals(1, mild.size());
        assertEquals("INFO", mild.get(0).severity());
    }

    @Test
    void httpWeatherFallsBackCleanlyWithoutApiKey() {
        var adapter = new WeatherProviderAdapter.HttpWeatherProviderAdapter("https://api.openweathermap.org", "");
        var summary = adapter.fetchSummary("Maharashtra", "Nashik");
        assertEquals("INDICATIVE_SAMPLE", summary.dataKind());
        assertEquals("Nashik", summary.district());
    }

    @Test
    void otpMaskingAndWebhookPayloadAreSafe() {
        assertEquals("***6789", OtpDeliveryAdapter.mask("+919876546789"));
        assertEquals("***", OtpDeliveryAdapter.mask("12"));
        String json = OtpDeliveryAdapter.WebhookOtpDeliveryAdapter.buildPayload("+919876546789", "REGISTER", "123456");
        assertTrue(json.contains("\"destination\":\"+919876546789\""));
        assertTrue(json.contains("\"purpose\":\"REGISTER\""));
        assertTrue(json.contains("\"code\":\"123456\""));
    }
}
