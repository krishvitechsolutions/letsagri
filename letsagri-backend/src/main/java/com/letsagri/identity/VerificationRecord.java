package com.letsagri.identity;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "verification_records")
public class VerificationRecord {

    public enum EntityType { FARMER, BUSINESS, EXPERT }
    public enum Status { PENDING, APPROVED, REJECTED, CHANGES_REQUESTED, EXPIRED }

    @Id
    private UUID id;

    @Column(name = "user_id", nullable = false)
    private UUID userId;

    @Enumerated(EnumType.STRING)
    @Column(name = "entity_type", nullable = false, length = 24)
    private EntityType entityType;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 24)
    private Status status;

    @Column(length = 160)
    private String reviewer;

    @Column(name = "decision_reason", length = 500)
    private String decisionReason;

    @Column(name = "valid_until")
    private Instant validUntil;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected VerificationRecord() {}

    public VerificationRecord(UUID userId, EntityType entityType) {
        this.id = UUID.randomUUID();
        this.userId = userId;
        this.entityType = entityType;
        this.status = Status.PENDING;
        this.createdAt = Instant.now();
        this.updatedAt = Instant.now();
    }

    public boolean isBadgeActive(Instant now) {
        return this.status == Status.APPROVED && (this.validUntil == null || now.isBefore(this.validUntil));
    }

    public void decide(Status newStatus, String reviewer, String reason, Instant validUntil) {
        this.status = newStatus;
        this.reviewer = reviewer;
        this.decisionReason = reason;
        this.validUntil = validUntil;
        this.updatedAt = Instant.now();
    }

    public UUID getId() { return id; }
    public UUID getUserId() { return userId; }
    public EntityType getEntityType() { return entityType; }
    public Status getStatus() { return status; }
    public String getReviewer() { return reviewer; }
    public String getDecisionReason() { return decisionReason; }
    public Instant getValidUntil() { return validUntil; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
}
