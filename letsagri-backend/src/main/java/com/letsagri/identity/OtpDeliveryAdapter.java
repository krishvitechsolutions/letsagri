package com.letsagri.identity;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;

/**
 * Port/adapter boundary for OTP SMS/Email delivery.
 * - Default (dev/CI): LoggingOtpDeliveryAdapter (letsagri.otp.provider=logging)
 * - Production: WebhookOtpDeliveryAdapter (letsagri.otp.provider=webhook)
 * Never logs raw OTP codes in any environment.
 */
public interface OtpDeliveryAdapter {
    void sendOtp(String destination, String purpose, String oneTimeCode);

    static String mask(String dest) {
        if (dest == null || dest.length() < 4) return "***";
        return "***" + dest.substring(dest.length() - 4);
    }

    @Component
    @ConditionalOnProperty(name = "letsagri.otp.provider", havingValue = "logging", matchIfMissing = true)
    class LoggingOtpDeliveryAdapter implements OtpDeliveryAdapter {
        private static final Logger log = LoggerFactory.getLogger(LoggingOtpDeliveryAdapter.class);

        @Override
        public void sendOtp(String destination, String purpose, String oneTimeCode) {
            log.info("OTP challenge queued (logging adapter) destination={} purpose={}", mask(destination), purpose);
        }
    }

    @Component
    @ConditionalOnProperty(name = "letsagri.otp.provider", havingValue = "webhook")
    class WebhookOtpDeliveryAdapter implements OtpDeliveryAdapter {
        private static final Logger log = LoggerFactory.getLogger(WebhookOtpDeliveryAdapter.class);

        private final String webhookUrl;
        private final String apiKey;
        private final HttpClient httpClient;

        public WebhookOtpDeliveryAdapter(
            @Value("${letsagri.otp.webhook-url}") String webhookUrl,
            @Value("${letsagri.otp.api-key:}") String apiKey
        ) {
            if (webhookUrl == null || webhookUrl.isBlank()) {
                throw new IllegalStateException("LETSAGRI_OTP_WEBHOOK_URL must be configured when letsagri.otp.provider=webhook");
            }
            this.webhookUrl = webhookUrl.trim();
            this.apiKey = apiKey == null ? "" : apiKey.trim();
            this.httpClient = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(5)).build();
        }

        @Override
        public void sendOtp(String destination, String purpose, String oneTimeCode) {
            String payload = buildPayload(destination, purpose, oneTimeCode);
            try {
                var builder = HttpRequest.newBuilder(URI.create(webhookUrl))
                    .timeout(Duration.ofSeconds(5))
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(payload));
                if (!apiKey.isEmpty()) {
                    builder.header("Authorization", "Bearer " + apiKey);
                }
                HttpResponse<Void> res = httpClient.send(builder.build(), HttpResponse.BodyHandlers.discarding());
                if (res.statusCode() >= 400) {
                    log.warn("OTP webhook returned non-success status={} destination={}", res.statusCode(), mask(destination));
                    throw new IllegalStateException("OTP provider returned HTTP " + res.statusCode());
                }
                log.info("OTP dispatched via webhook destination={} purpose={}", mask(destination), purpose);
            } catch (InterruptedException ex) {
                Thread.currentThread().interrupt();
                throw new IllegalStateException("OTP dispatch interrupted", ex);
            } catch (Exception ex) {
                if (ex instanceof IllegalStateException ise) throw ise;
                throw new IllegalStateException("Failed to dispatch OTP via webhook", ex);
            }
        }

        public static String buildPayload(String destination, String purpose, String code) {
            return "{\"destination\":\"" + escape(destination) + "\",\"purpose\":\"" + escape(purpose)
                + "\",\"code\":\"" + escape(code) + "\"}";
        }

        private static String escape(String v) {
            return v == null ? "" : v.replace("\\", "\\\\").replace("\"", "\\\"");
        }
    }
}
