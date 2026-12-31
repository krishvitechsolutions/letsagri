package com.letsagri.identity;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

/**
 * Port/adapter boundary for OTP SMS/Email delivery.
 * Replace LoggingOtpDeliveryAdapter with an SMS/Email provider (e.g. MSG91/SNS/SES) in staging/prod.
 */
public interface OtpDeliveryAdapter {
    void sendOtp(String destination, String purpose, String oneTimeCode);

    @Component
    class LoggingOtpDeliveryAdapter implements OtpDeliveryAdapter {
        private static final Logger log = LoggerFactory.getLogger(LoggingOtpDeliveryAdapter.class);

        @Override
        public void sendOtp(String destination, String purpose, String oneTimeCode) {
            // Never log raw OTP codes in staging/prod. Only masked destination metadata is emitted.
            log.info("OTP challenge queued for destination={} purpose={}", mask(destination), purpose);
        }

        private String mask(String dest) {
            if (dest == null || dest.length() < 4) return "***";
            return "***" + dest.substring(dest.length() - 4);
        }
    }
}
