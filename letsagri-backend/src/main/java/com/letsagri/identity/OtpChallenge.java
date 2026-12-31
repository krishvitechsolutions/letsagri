package com.letsagri.identity;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "otp_challenges")
public class OtpChallenge {

    public enum Purpose { REGISTER, LOGIN, RECOVERY }

    public static final int MAX_ATTEMPTS = 5;

    @Id
    private UUID id;

    @Column(nullable = false, length = 160)
    private String destination;

    @Column(name = "code_hash", nullable = false, length = 255)
    private String codeHash;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private Purpose purpose;

    @Column(nullable = false)
    private int attempts;

    @Column(name = "expires_at", nullable = false)
    private Instant expiresAt;

    @Column(name = "consumed_at")
    private Instant consumedAt;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    protected OtpChallenge() {}

    public OtpChallenge(String destination, String codeHash, Purpose purpose, Instant expiresAt) {
        this.id = UUID.randomUUID();
        this.destination = destination.trim().toLowerCase();
        this.codeHash = codeHash;
        this.purpose = purpose;
        this.attempts = 0;
        this.expiresAt = expiresAt;
        this.createdAt = Instant.now();
    }

    public boolean isExpired(Instant now) {
        return now.isAfter(this.expiresAt);
    }

    public boolean isUsable(Instant now) {
        return this.consumedAt == null && this.attempts < MAX_ATTEMPTS && !isExpired(now);
    }

    public void recordFailedAttempt() {
        this.attempts += 1;
    }

    public void markConsumed(Instant now) {
        this.consumedAt = now;
    }

    public UUID getId() { return id; }
    public String getDestination() { return destination; }
    public String getCodeHash() { return codeHash; }
    public Purpose getPurpose() { return purpose; }
    public int getAttempts() { return attempts; }
    public Instant getExpiresAt() { return expiresAt; }
    public Instant getConsumedAt() { return consumedAt; }
}
