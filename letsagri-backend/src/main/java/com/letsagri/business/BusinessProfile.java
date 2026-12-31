package com.letsagri.business;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "business_profiles")
public class BusinessProfile {

    public enum VerificationStatus { PENDING, APPROVED, REJECTED, CHANGES_REQUESTED }

    @Id
    private UUID id;

    @Column(name = "user_id", nullable = false, unique = true)
    private UUID userId;

    @Column(name = "business_name", nullable = false, length = 160)
    private String businessName;

    @Column(name = "business_type", nullable = false, length = 60)
    private String businessType;

    @Column(name = "gst_or_reg_ref", length = 60)
    private String gstOrRegRef;

    @Column(name = "service_states", length = 300)
    private String serviceStates;

    @Column(name = "contact_email", length = 160)
    private String contactEmail;

    @Column(name = "contact_phone", length = 40)
    private String contactPhone;

    @Column(name = "requested_categories", length = 400)
    private String requestedCategories;

    @Column(name = "document_object_key", length = 400)
    private String documentObjectKey;

    @Enumerated(EnumType.STRING)
    @Column(name = "verification_status", nullable = false, length = 24)
    private VerificationStatus verificationStatus;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected BusinessProfile() {}

    public BusinessProfile(
        UUID userId, String businessName, String businessType, String gstOrRegRef,
        String serviceStates, String contactEmail, String contactPhone, String requestedCategories
    ) {
        this.id = UUID.randomUUID();
        this.userId = userId;
        this.businessName = businessName.trim();
        this.businessType = businessType.trim();
        this.gstOrRegRef = gstOrRegRef;
        this.serviceStates = serviceStates;
        this.contactEmail = contactEmail;
        this.contactPhone = contactPhone;
        this.requestedCategories = requestedCategories;
        this.verificationStatus = VerificationStatus.PENDING;
        this.createdAt = Instant.now();
        this.updatedAt = Instant.now();
    }

    public UUID getId() { return id; }
    public UUID getUserId() { return userId; }
    public String getBusinessName() { return businessName; }
    public String getBusinessType() { return businessType; }
    public String getGstOrRegRef() { return gstOrRegRef; }
    public String getServiceStates() { return serviceStates; }
    public String getRequestedCategories() { return requestedCategories; }
    public String getDocumentObjectKey() { return documentObjectKey; }
    public void setDocumentObjectKey(String key) { this.documentObjectKey = key; this.updatedAt = Instant.now(); }
    public VerificationStatus getVerificationStatus() { return verificationStatus; }
    public void setVerificationStatus(VerificationStatus status) { this.verificationStatus = status; this.updatedAt = Instant.now(); }
}
