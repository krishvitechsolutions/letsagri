package com.letsagri.marketplace;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "listings")
public class Listing {

    public enum SellerType { FARMER, VERIFIED_BUSINESS }
    public enum Status { PENDING_REVIEW, APPROVED, PAUSED, REJECTED, EXPIRED, REMOVED }

    @Id
    private UUID id;

    @Column(name = "seller_user_id")
    private UUID sellerUserId;

    @Column(name = "seller_name", nullable = false, length = 140)
    private String sellerName;

    @Enumerated(EnumType.STRING)
    @Column(name = "seller_type", nullable = false, length = 24)
    private SellerType sellerType;

    @Column(name = "category_slug", nullable = false, length = 80)
    private String categorySlug;

    @Column(name = "title_en", nullable = false, length = 160)
    private String titleEn;

    @Column(name = "title_hi", nullable = false, length = 160)
    private String titleHi;

    @Column(name = "variety_or_spec", length = 120)
    private String varietyOrSpec;

    @Column(nullable = false, length = 800)
    private String description;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal quantity;

    @Column(nullable = false, length = 40)
    private String unit;

    @Column(name = "expected_price_inr", nullable = false, precision = 12, scale = 2)
    private BigDecimal expectedPriceInr;

    @Column(nullable = false, length = 30)
    private String season;

    @Column(nullable = false, length = 80)
    private String state;

    @Column(nullable = false, length = 80)
    private String district;

    @Column(name = "compliance_ref", length = 160)
    private String complianceRef;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 24)
    private Status status;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected Listing() {}

    public Listing(
        UUID sellerUserId, String sellerName, SellerType sellerType, String categorySlug,
        String titleEn, String titleHi, String varietyOrSpec, String description,
        BigDecimal quantity, String unit, BigDecimal expectedPriceInr, String season,
        String state, String district, String complianceRef
    ) {
        this.id = UUID.randomUUID();
        this.sellerUserId = sellerUserId;
        this.sellerName = sellerName.trim();
        this.sellerType = sellerType;
        this.categorySlug = categorySlug.trim();
        this.titleEn = titleEn.trim();
        this.titleHi = (titleHi == null || titleHi.isBlank()) ? titleEn.trim() : titleHi.trim();
        this.varietyOrSpec = varietyOrSpec;
        this.description = description.trim();
        this.quantity = quantity;
        this.unit = unit.trim();
        this.expectedPriceInr = expectedPriceInr;
        this.season = (season == null || season.isBlank()) ? "Seasonal" : season.trim();
        this.state = state.trim();
        this.district = district.trim();
        this.complianceRef = complianceRef;
        // All new listings require review before appearing in public search.
        this.status = Status.PENDING_REVIEW;
        this.createdAt = Instant.now();
        this.updatedAt = Instant.now();
    }

    public UUID getId() { return id; }
    public UUID getSellerUserId() { return sellerUserId; }
    public String getSellerName() { return sellerName; }
    public SellerType getSellerType() { return sellerType; }
    public String getCategorySlug() { return categorySlug; }
    public String getTitleEn() { return titleEn; }
    public String getTitleHi() { return titleHi; }
    public String getVarietyOrSpec() { return varietyOrSpec; }
    public String getDescription() { return description; }
    public BigDecimal getQuantity() { return quantity; }
    public String getUnit() { return unit; }
    public BigDecimal getExpectedPriceInr() { return expectedPriceInr; }
    public String getSeason() { return season; }
    public String getState() { return state; }
    public String getDistrict() { return district; }
    public String getComplianceRef() { return complianceRef; }
    public Status getStatus() { return status; }
    public void setStatus(Status status) { this.status = status; this.updatedAt = Instant.now(); }
    public Instant getCreatedAt() { return createdAt; }
}
