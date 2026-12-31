package com.letsagri.marketplace;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "seller_responses")
public class SellerResponse {

    @Id
    private UUID id;

    @Column(name = "enquiry_id", nullable = false)
    private UUID enquiryId;

    @Column(name = "seller_user_id", nullable = false)
    private UUID sellerUserId;

    @Column(name = "response_text", nullable = false, length = 1000)
    private String responseText;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    protected SellerResponse() {}

    public SellerResponse(UUID enquiryId, UUID sellerUserId, String responseText) {
        this.id = UUID.randomUUID();
        this.enquiryId = enquiryId;
        this.sellerUserId = sellerUserId;
        this.responseText = responseText.trim();
        this.createdAt = Instant.now();
    }

    public UUID getId() { return id; }
    public UUID getEnquiryId() { return enquiryId; }
    public UUID getSellerUserId() { return sellerUserId; }
    public String getResponseText() { return responseText; }
    public Instant getCreatedAt() { return createdAt; }
}
