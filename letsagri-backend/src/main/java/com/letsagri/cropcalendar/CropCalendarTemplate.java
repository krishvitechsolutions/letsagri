package com.letsagri.cropcalendar;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "crop_calendar_templates")
public class CropCalendarTemplate {

    @Id
    private UUID id;

    @Column(name = "crop_name", nullable = false, length = 80)
    private String cropName;

    @Column(nullable = false, length = 80)
    private String region;

    @Column(nullable = false, length = 40)
    private String season;

    @Column(name = "summary_en", nullable = false, length = 320)
    private String summaryEn;

    @Column(name = "summary_hi", nullable = false, length = 320)
    private String summaryHi;

    @Column(name = "reviewed_by", nullable = false, length = 120)
    private String reviewedBy;

    @Column(name = "source_reference", length = 240)
    private String sourceReference;

    @Column(nullable = false)
    private boolean active;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected CropCalendarTemplate() {}

    public CropCalendarTemplate(
        String cropName, String region, String season, String summaryEn, String summaryHi,
        String reviewedBy, String sourceReference
    ) {
        this.id = UUID.randomUUID();
        this.cropName = cropName.trim();
        this.region = region == null || region.isBlank() ? "India-wide" : region.trim();
        this.season = season.trim();
        this.summaryEn = summaryEn.trim();
        this.summaryHi = summaryHi.trim();
        this.reviewedBy = reviewedBy.trim();
        this.sourceReference = sourceReference;
        this.active = true;
        this.createdAt = Instant.now();
        this.updatedAt = Instant.now();
    }

    public UUID getId() { return id; }
    public String getCropName() { return cropName; }
    public String getRegion() { return region; }
    public String getSeason() { return season; }
    public String getSummaryEn() { return summaryEn; }
    public String getSummaryHi() { return summaryHi; }
    public String getReviewedBy() { return reviewedBy; }
    public String getSourceReference() { return sourceReference; }
    public boolean isActive() { return active; }
}
