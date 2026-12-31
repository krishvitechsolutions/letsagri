package com.letsagri.cropscan;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "crop_scan_cases")
public class CropScanCase {

    public enum Status { AWAITING_UPLOAD, PENDING, COMPLETED, ESCALATED, EXPERT_REVIEWED }

    @Id
    private UUID id;

    @Column(name = "farmer_user_id", nullable = false)
    private UUID farmerUserId;

    @Column(name = "farm_plot_id")
    private UUID farmPlotId;

    @Column(name = "crop_name", nullable = false, length = 80)
    private String cropName;

    @Column(length = 80)
    private String variety;

    @Column(name = "growth_stage", length = 60)
    private String growthStage;

    @Column(length = 80)
    private String state;

    @Column(length = 80)
    private String district;

    @Column(name = "symptoms_note", length = 600)
    private String symptomsNote;

    @Column(name = "training_consent_granted", nullable = false)
    private boolean trainingConsentGranted;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 24)
    private Status status;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected CropScanCase() {}

    public CropScanCase(
        UUID farmerUserId, UUID farmPlotId, String cropName, String variety, String growthStage,
        String state, String district, String symptomsNote, boolean trainingConsentGranted
    ) {
        this.id = UUID.randomUUID();
        this.farmerUserId = farmerUserId;
        this.farmPlotId = farmPlotId;
        this.cropName = cropName.trim();
        this.variety = variety;
        this.growthStage = growthStage;
        this.state = state;
        this.district = district;
        this.symptomsNote = symptomsNote;
        this.trainingConsentGranted = trainingConsentGranted;
        this.status = Status.AWAITING_UPLOAD;
        this.createdAt = Instant.now();
        this.updatedAt = Instant.now();
    }

    public UUID getId() { return id; }
    public UUID getFarmerUserId() { return farmerUserId; }
    public String getCropName() { return cropName; }
    public String getVariety() { return variety; }
    public String getGrowthStage() { return growthStage; }
    public String getState() { return state; }
    public String getDistrict() { return district; }
    public String getSymptomsNote() { return symptomsNote; }
    public boolean isTrainingConsentGranted() { return trainingConsentGranted; }
    public Status getStatus() { return status; }
    public void setStatus(Status status) { this.status = status; this.updatedAt = Instant.now(); }
    public Instant getCreatedAt() { return createdAt; }
}
