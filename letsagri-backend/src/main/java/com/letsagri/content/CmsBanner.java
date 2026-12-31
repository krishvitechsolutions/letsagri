package com.letsagri.content;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "cms_banners")
public class CmsBanner {

    @Id
    private UUID id;

    @Column(nullable = false, length = 10)
    private String locale;

    @Column(nullable = false, length = 180)
    private String headline;

    @Column(nullable = false, length = 360)
    private String subheadline;

    @Column(name = "primary_cta_label", nullable = false, length = 60)
    private String primaryCtaLabel;

    @Column(name = "primary_cta_href", nullable = false, length = 200)
    private String primaryCtaHref;

    @Column(name = "secondary_cta_label", length = 60)
    private String secondaryCtaLabel;

    @Column(name = "secondary_cta_href", length = 200)
    private String secondaryCtaHref;

    @Column(name = "image_url", nullable = false, length = 400)
    private String imageUrl;

    @Column(name = "display_order", nullable = false)
    private int displayOrder;

    @Column(nullable = false)
    private boolean active;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected CmsBanner() {}

    public UUID getId() { return id; }
    public String getLocale() { return locale; }
    public String getHeadline() { return headline; }
    public String getSubheadline() { return subheadline; }
    public String getPrimaryCtaLabel() { return primaryCtaLabel; }
    public String getPrimaryCtaHref() { return primaryCtaHref; }
    public String getSecondaryCtaLabel() { return secondaryCtaLabel; }
    public String getSecondaryCtaHref() { return secondaryCtaHref; }
    public String getImageUrl() { return imageUrl; }
    public int getDisplayOrder() { return displayOrder; }
    public boolean isActive() { return active; }
}
