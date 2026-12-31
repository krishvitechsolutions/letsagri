package com.letsagri.content;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "platform_settings")
public class PlatformSettings {

    @Id
    private UUID id;

    @Column(name = "brand_name", nullable = false, length = 80)
    private String brandName;

    @Column(name = "tagline_en", nullable = false, length = 240)
    private String taglineEn;

    @Column(name = "tagline_hi", nullable = false, length = 240)
    private String taglineHi;

    @Column(name = "support_email", nullable = false, length = 160)
    private String supportEmail;

    @Column(name = "support_phone", nullable = false, length = 40)
    private String supportPhone;

    @Column(nullable = false, length = 200)
    private String headquarters;

    @Column(name = "rating_text", nullable = false, length = 80)
    private String ratingText;

    @Column(name = "user_count_text", nullable = false, length = 80)
    private String userCountText;

    @Column(name = "supported_locales", nullable = false)
    private String supportedLocales;

    @Column(name = "marketplace_mode", nullable = false, length = 40)
    private String marketplaceMode;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected PlatformSettings() {}

    public UUID getId() { return id; }
    public String getBrandName() { return brandName; }
    public void setBrandName(String brandName) { this.brandName = brandName; }
    public String getTaglineEn() { return taglineEn; }
    public void setTaglineEn(String taglineEn) { this.taglineEn = taglineEn; }
    public String getTaglineHi() { return taglineHi; }
    public void setTaglineHi(String taglineHi) { this.taglineHi = taglineHi; }
    public String getSupportEmail() { return supportEmail; }
    public void setSupportEmail(String supportEmail) { this.supportEmail = supportEmail; }
    public String getSupportPhone() { return supportPhone; }
    public void setSupportPhone(String supportPhone) { this.supportPhone = supportPhone; }
    public String getHeadquarters() { return headquarters; }
    public void setHeadquarters(String headquarters) { this.headquarters = headquarters; }
    public String getRatingText() { return ratingText; }
    public void setRatingText(String ratingText) { this.ratingText = ratingText; }
    public String getUserCountText() { return userCountText; }
    public void setUserCountText(String userCountText) { this.userCountText = userCountText; }
    public String getSupportedLocales() { return supportedLocales; }
    public void setSupportedLocales(String supportedLocales) { this.supportedLocales = supportedLocales; }
    public String getMarketplaceMode() { return marketplaceMode; }
    public Instant getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(Instant updatedAt) { this.updatedAt = updatedAt; }
}
