package com.letsagri.identity;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "consent_records")
public class ConsentRecord {

    public enum ConsentType {
        TERMS_AND_PRIVACY,
        LOCATION,
        CAMERA,
        NOTIFICATIONS,
        AI_TRAINING_OPT_IN
    }

    @Id
    private UUID id;

    @Column(name = "user_id", nullable = false)
    private UUID userId;

    @Enumerated(EnumType.STRING)
    @Column(name = "consent_type", nullable = false, length = 40)
    private ConsentType consentType;

    @Column(nullable = false)
    private boolean granted;

    @Column(name = "policy_version", nullable = false, length = 24)
    private String policyVersion;

    @Column(name = "source_channel", nullable = false, length = 24)
    private String sourceChannel;

    @Column(name = "recorded_at", nullable = false)
    private Instant recordedAt;

    protected ConsentRecord() {}

    public ConsentRecord(UUID userId, ConsentType consentType, boolean granted, String policyVersion, String sourceChannel) {
        this.id = UUID.randomUUID();
        this.userId = userId;
        this.consentType = consentType;
        this.granted = granted;
        this.policyVersion = policyVersion == null || policyVersion.isBlank() ? "v3.0" : policyVersion;
        this.sourceChannel = sourceChannel == null || sourceChannel.isBlank() ? "WEB" : sourceChannel;
        this.recordedAt = Instant.now();
    }

    public UUID getId() { return id; }
    public UUID getUserId() { return userId; }
    public ConsentType getConsentType() { return consentType; }
    public boolean isGranted() { return granted; }
    public String getPolicyVersion() { return policyVersion; }
    public String getSourceChannel() { return sourceChannel; }
    public Instant getRecordedAt() { return recordedAt; }
}
