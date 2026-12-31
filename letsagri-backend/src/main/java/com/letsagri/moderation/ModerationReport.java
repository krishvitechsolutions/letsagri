package com.letsagri.moderation;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "moderation_reports")
public class ModerationReport {

    public enum EntityType { POST, COMMENT, COMMUNITY }
    public enum Reason { SPAM, HARASSMENT, SCAM, UNSAFE_ADVICE, MISINFORMATION, OTHER }
    public enum Status { OPEN, ACTION_TAKEN, DISMISSED }

    @Id
    private UUID id;

    @Column(name = "reporter_user_id", nullable = false)
    private UUID reporterUserId;

    @Enumerated(EnumType.STRING)
    @Column(name = "entity_type", nullable = false, length = 24)
    private EntityType entityType;

    @Column(name = "entity_id", nullable = false)
    private UUID entityId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 40)
    private Reason reason;

    @Column(length = 500)
    private String details;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 24)
    private Status status;

    @Column(length = 160)
    private String reviewer;

    @Column(name = "resolution_note", length = 500)
    private String resolutionNote;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected ModerationReport() {}

    public ModerationReport(UUID reporterUserId, EntityType entityType, UUID entityId, Reason reason, String details) {
        this.id = UUID.randomUUID();
        this.reporterUserId = reporterUserId;
        this.entityType = entityType;
        this.entityId = entityId;
        this.reason = reason;
        this.details = details;
        this.status = Status.OPEN;
        this.createdAt = Instant.now();
        this.updatedAt = Instant.now();
    }

    public void resolve(Status newStatus, String reviewer, String note) {
        this.status = newStatus;
        this.reviewer = reviewer;
        this.resolutionNote = note;
        this.updatedAt = Instant.now();
    }

    public UUID getId() { return id; }
    public UUID getReporterUserId() { return reporterUserId; }
    public EntityType getEntityType() { return entityType; }
    public UUID getEntityId() { return entityId; }
    public Reason getReason() { return reason; }
    public String getDetails() { return details; }
    public Status getStatus() { return status; }
    public String getReviewer() { return reviewer; }
    public String getResolutionNote() { return resolutionNote; }
    public Instant getCreatedAt() { return createdAt; }
}
