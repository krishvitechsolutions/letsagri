package com.letsagri.marketplace;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "listing_reports")
public class ListingReport {

    public enum Reason { SCAM, MISLEADING_CLAIM, PROHIBITED_ITEM, WRONG_PRICE, OTHER }
    public enum Status { OPEN, REMOVED, DISMISSED }

    @Id
    private UUID id;

    @Column(name = "listing_id", nullable = false)
    private UUID listingId;

    @Column(name = "reporter_user_id", nullable = false)
    private UUID reporterUserId;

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

    protected ListingReport() {}

    public ListingReport(UUID listingId, UUID reporterUserId, Reason reason, String details) {
        this.id = UUID.randomUUID();
        this.listingId = listingId;
        this.reporterUserId = reporterUserId;
        this.reason = reason;
        this.details = details;
        this.status = Status.OPEN;
        this.createdAt = Instant.now();
    }

    public UUID getId() { return id; }
    public UUID getListingId() { return listingId; }
    public Reason getReason() { return reason; }
    public Status getStatus() { return status; }
}
