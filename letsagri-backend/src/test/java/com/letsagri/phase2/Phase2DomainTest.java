package com.letsagri.phase2;

import com.letsagri.identity.ConsentRecord;
import com.letsagri.identity.OtpChallenge;
import com.letsagri.identity.VerificationRecord;
import org.junit.jupiter.api.Test;

import java.time.Duration;
import java.time.Instant;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;

class Phase2DomainTest {

    @Test
    void otpChallengeBlocksExpiredAndConsumedAndMaxAttempts() {
        var now = Instant.now();
        var otp = new OtpChallenge("farmer@example.com", "hashed", OtpChallenge.Purpose.REGISTER, now.plus(Duration.ofMinutes(5)));
        assertTrue(otp.isUsable(now));
        assertFalse(otp.isUsable(now.plus(Duration.ofMinutes(6))));

        for (int i = 0; i < OtpChallenge.MAX_ATTEMPTS; i++) {
            otp.recordFailedAttempt();
        }
        assertFalse(otp.isUsable(now));

        var fresh = new OtpChallenge("farmer@example.com", "hashed", OtpChallenge.Purpose.LOGIN, now.plus(Duration.ofMinutes(5)));
        fresh.markConsumed(now);
        assertFalse(fresh.isUsable(now));
    }

    @Test
    void verifiedBadgeActiveOnlyWhenApprovedAndNotExpired() {
        var now = Instant.now();
        var rec = new VerificationRecord(UUID.randomUUID(), VerificationRecord.EntityType.BUSINESS);
        assertFalse(rec.isBadgeActive(now));

        rec.decide(VerificationRecord.Status.APPROVED, "admin@letsagri.local", "Docs verified", now.plus(Duration.ofDays(365)));
        assertTrue(rec.isBadgeActive(now));
        assertFalse(rec.isBadgeActive(now.plus(Duration.ofDays(400))));

        rec.decide(VerificationRecord.Status.REJECTED, "admin@letsagri.local", "Missing licence", null);
        assertFalse(rec.isBadgeActive(now));
    }

    @Test
    void consentDefaultsToPolicyV3() {
        var consent = new ConsentRecord(UUID.randomUUID(), ConsentRecord.ConsentType.AI_TRAINING_OPT_IN, false, null, null);
        assertFalse(consent.isGranted());
        assertEquals("v3.0", consent.getPolicyVersion());
        assertEquals("WEB", consent.getSourceChannel());
    }
}
