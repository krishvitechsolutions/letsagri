package com.letsagri.cropcalendar;

import jakarta.persistence.*;
import java.util.UUID;

@Entity
@Table(name = "crop_stage_activities")
public class CropStageActivity {

    public enum ActivityType { MONITORING, IRRIGATION, SOIL, HARVEST, PLANNING }

    @Id
    private UUID id;

    @Column(name = "template_id", nullable = false)
    private UUID templateId;

    @Column(name = "growth_stage", nullable = false, length = 60)
    private String growthStage;

    @Column(name = "day_offset", nullable = false)
    private int dayOffset;

    @Column(name = "title_en", nullable = false, length = 180)
    private String titleEn;

    @Column(name = "title_hi", nullable = false, length = 180)
    private String titleHi;

    @Column(name = "guidance_en", nullable = false, length = 500)
    private String guidanceEn;

    @Column(name = "guidance_hi", nullable = false, length = 500)
    private String guidanceHi;

    @Enumerated(EnumType.STRING)
    @Column(name = "activity_type", nullable = false, length = 40)
    private ActivityType activityType;

    protected CropStageActivity() {}

    public UUID getId() { return id; }
    public UUID getTemplateId() { return templateId; }
    public String getGrowthStage() { return growthStage; }
    public int getDayOffset() { return dayOffset; }
    public String getTitleEn() { return titleEn; }
    public String getTitleHi() { return titleHi; }
    public String getGuidanceEn() { return guidanceEn; }
    public String getGuidanceHi() { return guidanceHi; }
    public ActivityType getActivityType() { return activityType; }
}
