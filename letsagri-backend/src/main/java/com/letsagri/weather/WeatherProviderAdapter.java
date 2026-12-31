package com.letsagri.weather;

import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

/**
 * Port/adapter for weather providers (swap with IMD / OpenWeather / Tomorrow.io in staging/prod).
 * Always exposes provider name, dataKind (FORECAST vs OBSERVED vs INDICATIVE_SAMPLE), and fetchedAt.
 */
public interface WeatherProviderAdapter {

    record WeatherAlert(String severity, String titleEn, String titleHi, String cautionNote) {}

    record WeatherSummary(
        String state,
        String district,
        String providerName,
        String dataKind,
        BigDecimal tempCelsius,
        int humidityPct,
        BigDecimal windKmph,
        int rainProbPct,
        String conditionText,
        Instant fetchedAt,
        String disclaimer,
        List<WeatherAlert> alerts
    ) {}

    WeatherSummary fetchSummary(String state, String district);

    @Component
    class IndicativeWeatherAdapter implements WeatherProviderAdapter {
        @Override
        public WeatherSummary fetchSummary(String state, String district) {
            String safeState = (state == null || state.isBlank()) ? "Madhya Pradesh" : state.trim();
            String safeDistrict = (district == null || district.isBlank()) ? "Sehore" : district.trim();
            return new WeatherSummary(
                safeState,
                safeDistrict,
                "LetsAgri Indicative Adapter (Pre-Provider)",
                "INDICATIVE_SAMPLE",
                new BigDecimal("26.5"),
                62,
                new BigDecimal("11.2"),
                20,
                "Partly cloudy with mild morning breeze",
                Instant.now(),
                "Indicative forecast only — not a guaranteed outcome. Verify local conditions before field work.",
                List.of(
                    new WeatherAlert(
                        "INFO",
                        "Mild breeze window for field scouting",
                        "खेत निरीक्षण के लिए अनुकूल हल्की हवा",
                        "Check actual local wind speed before any spraying activity and follow product label guidance."
                    )
                )
            );
        }
    }
}
