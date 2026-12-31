package com.letsagri.moderation;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "appeals")
public class Appeal {

    public enum EntityType { LISTING, POST, VERIFICATION, ACCOUNT }
    public enum Status { OPEN, UPHELD, OVERTURNED }

    @Id
    private UUID id;

    @Column(name = "appellant_user_id", nullable = false)
    private UUID appellantUserId;

    @Enumerated(EnumType.STRING)
    @Column(name = "entity_type", nullable = false, length = 24)
    private EntityType entityType;

    @Column(name = "entity_id", nullable = false)
    private UUID entityId;

    @Column(nullable = false, length = 600)
    private String reason;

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

    protected Appeal() {}

    public Appeal(UUID appellantUserId, EntityType entityType, UUID entityId, String reason) {
        this.id = UUID.randomUUID();
        this.appellantUserId = appellantUserId;
        this.entityType = entityType;
        this.entityId = entityId;
        this.reason = reason.trim();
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
    public UUID getAppellantUserId() { return appellantUserId; }
    public EntityType getEntityType() { return entityType; }
    public UUID getEntityId() { return entityId; }
    public String getReason() { return reason; }
    public Status getStatus() { return status; }
    public String getReviewer() { return reviewer; }
    public String getResolutionNote() { return resolutionNote; }
    public Instant getCreatedAt() { return createdAt; }
}
