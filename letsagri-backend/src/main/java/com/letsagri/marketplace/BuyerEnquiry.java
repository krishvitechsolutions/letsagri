package com.letsagri.marketplace;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "buyer_enquiries")
public class BuyerEnquiry {

    public enum Status { OPEN, RESPONDED, CLOSED }

    @Id
    private UUID id;

    @Column(name = "listing_id", nullable = false)
    private UUID listingId;

    @Column(name = "buyer_user_id", nullable = false)
    private UUID buyerUserId;

    @Column(name = "buyer_name", nullable = false, length = 120)
    private String buyerName;

    @Column(name = "buyer_contact", nullable = false, length = 160)
    private String buyerContact;

    @Column(name = "quantity_requested", precision = 12, scale = 2)
    private BigDecimal quantityRequested;

    @Column(nullable = false, length = 1000)
    private String message;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 24)
    private Status status;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected BuyerEnquiry() {}

    public BuyerEnquiry(UUID listingId, UUID buyerUserId, String buyerName, String buyerContact, BigDecimal quantityRequested, String message) {
        this.id = UUID.randomUUID();
        this.listingId = listingId;
        this.buyerUserId = buyerUserId;
        this.buyerName = buyerName.trim();
        this.buyerContact = buyerContact.trim();
        this.quantityRequested = quantityRequested;
        this.message = message.trim();
        this.status = Status.OPEN;
        this.createdAt = Instant.now();
        this.updatedAt = Instant.now();
    }

    public UUID getId() { return id; }
    public UUID getListingId() { return listingId; }
    public UUID getBuyerUserId() { return buyerUserId; }
    public String getBuyerName() { return buyerName; }
    public String getBuyerContact() { return buyerContact; }
    public BigDecimal getQuantityRequested() { return quantityRequested; }
    public String getMessage() { return message; }
    public Status getStatus() { return status; }
    public void setStatus(Status status) { this.status = status; this.updatedAt = Instant.now(); }
    public Instant getCreatedAt() { return createdAt; }
}
