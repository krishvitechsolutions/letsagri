package com.letsagri.weather;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Port/adapter for weather providers:
 * - Default (dev/CI): IndicativeWeatherAdapter (letsagri.weather.provider=indicative)
 * - Production: HttpWeatherProviderAdapter (letsagri.weather.provider=http, OpenWeather-compatible API)
 * Always exposes provider name, dataKind, fetchedAt, and cautious non-guarantee alerts.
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

    static List<WeatherAlert> buildCautiousAlerts(BigDecimal tempC, BigDecimal windKmph, int humidityPct) {
        List<WeatherAlert> alerts = new ArrayList<>();
        if (tempC.compareTo(new BigDecimal("38")) >= 0) {
            alerts.add(new WeatherAlert(
                "CAUTION",
                "High temperature notice",
                "उच्च तापमान चेतावनी",
                "Avoid midday field work and check soil moisture early morning. Forecast is indicative."
            ));
        }
        if (windKmph.compareTo(new BigDecimal("25")) >= 0) {
            alerts.add(new WeatherAlert(
                "CAUTION",
                "Elevated wind speed — caution for spraying",
                "तेज़ हवा — छिड़काव में सावधानी रखें",
                "Wind speeds may reduce spray accuracy or increase drift. Confirm local conditions and product label guidance."
            ));
        }
        if (humidityPct >= 85) {
            alerts.add(new WeatherAlert(
                "INFO",
                "High humidity — monitor leaves closely",
                "अधिक नमी — पत्तियों की नियमित जांच करें",
                "Prolonged humidity can elevate fungal stress risk. Scout plots regularly; no automated dosages issued."
            ));
        }
        if (alerts.isEmpty()) {
            alerts.add(new WeatherAlert(
                "INFO",
                "Mild breeze window for field scouting",
                "खेत निरीक्षण के लिए अनुकूल हल्की हवा",
                "Check actual local wind speed before any spraying activity and follow product label guidance."
            ));
        }
        return alerts;
    }

    @Component
    @ConditionalOnProperty(name = "letsagri.weather.provider", havingValue = "indicative", matchIfMissing = true)
    class IndicativeWeatherAdapter implements WeatherProviderAdapter {
        @Override
        public WeatherSummary fetchSummary(String state, String district) {
            String safeState = (state == null || state.isBlank()) ? "Madhya Pradesh" : state.trim();
            String safeDistrict = (district == null || district.isBlank()) ? "Sehore" : district.trim();
            BigDecimal temp = new BigDecimal("26.5");
            BigDecimal wind = new BigDecimal("11.2");
            int humidity = 62;
            return new WeatherSummary(
                safeState,
                safeDistrict,
                "LetsAgri Indicative Adapter (Pre-Provider)",
                "INDICATIVE_SAMPLE",
                temp,
                humidity,
                wind,
                20,
                "Partly cloudy with mild morning breeze",
                Instant.now(),
                "Indicative forecast only — not a guaranteed outcome. Verify local conditions before field work.",
                buildCautiousAlerts(temp, wind, humidity)
            );
        }
    }

    @Component
    @ConditionalOnProperty(name = "letsagri.weather.provider", havingValue = "http")
    class HttpWeatherProviderAdapter implements WeatherProviderAdapter {
        private static final Logger log = LoggerFactory.getLogger(HttpWeatherProviderAdapter.class);
        private static final Pattern NUM = Pattern.compile("\"%s\"\\s*:\\s*(-?\\d+(?:\\.\\d+)?)");
        private static final Pattern STR = Pattern.compile("\"%s\"\\s*:\\s*\"([^\"]+)\"");

        private final String baseUrl;
        private final String apiKey;
        private final HttpClient httpClient;
        private final IndicativeWeatherAdapter fallback = new IndicativeWeatherAdapter();

        public HttpWeatherProviderAdapter(
            @Value("${letsagri.weather.base-url:https://api.openweathermap.org}") String baseUrl,
            @Value("${letsagri.weather.api-key:}") String apiKey
        ) {
            this.baseUrl = baseUrl.replaceAll("/+$", "");
            this.apiKey = apiKey == null ? "" : apiKey.trim();
            this.httpClient = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(5)).build();
        }

        @Override
        public WeatherSummary fetchSummary(String state, String district) {
            if (apiKey.isEmpty()) {
                log.warn("LETSAGRI_WEATHER_API_KEY not set; falling back to indicative weather adapter.");
                return fallback.fetchSummary(state, district);
            }
            try {
                String q = URLEncoder.encode(district.trim() + ",IN", StandardCharsets.UTF_8);
                String url = baseUrl + "/data/2.5/weather?q=" + q + "&units=metric&appid=" + URLEncoder.encode(apiKey, StandardCharsets.UTF_8);
                HttpRequest req = HttpRequest.newBuilder(URI.create(url)).timeout(Duration.ofSeconds(5)).GET().build();
                HttpResponse<String> res = httpClient.send(req, HttpResponse.BodyHandlers.ofString());
                if (res.statusCode() != 200) {
                    log.warn("Weather provider returned HTTP {}; falling back to indicative data.", res.statusCode());
                    return fallback.fetchSummary(state, district);
                }
                String json = res.body();
                BigDecimal temp = extractNumber(json, "temp", new BigDecimal("26.5"));
                int humidity = extractNumber(json, "humidity", new BigDecimal("60")).intValue();
                // OpenWeather returns wind speed in m/s; convert to km/h.
                BigDecimal windKmph = extractNumber(json, "speed", new BigDecimal("3.0"))
                    .multiply(new BigDecimal("3.6"))
                    .setScale(1, RoundingMode.HALF_UP);
                String desc = extractString(json, "description", "Current observed conditions");

                return new WeatherSummary(
                    state.trim(),
                    district.trim(),
                    "OpenWeather-Compatible Live Feed",
                    "OBSERVED",
                    temp,
                    humidity,
                    windKmph,
                    0,
                    desc,
                    Instant.now(),
                    "Weather data from external provider — verify local field conditions before spraying or irrigation.",
                    buildCautiousAlerts(temp, windKmph, humidity)
                );
            } catch (InterruptedException ex) {
                Thread.currentThread().interrupt();
                return fallback.fetchSummary(state, district);
            } catch (Exception ex) {
                log.warn("Weather provider fetch failed ({}); using indicative fallback.", ex.getMessage());
                return fallback.fetchSummary(state, district);
            }
        }

        private BigDecimal extractNumber(String json, String key, BigDecimal def) {
            Matcher m = Pattern.compile(String.format(NUM.pattern(), Pattern.quote(key))).matcher(json);
            return m.find() ? new BigDecimal(m.group(1)) : def;
        }

        private String extractString(String json, String key, String def) {
            Matcher m = Pattern.compile(String.format(STR.pattern(), Pattern.quote(key))).matcher(json);
            return m.find() ? m.group(1) : def;
        }
    }
}
