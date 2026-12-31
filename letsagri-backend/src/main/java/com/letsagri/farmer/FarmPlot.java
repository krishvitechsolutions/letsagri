package com.letsagri.farmer;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

@Entity
@Table(name = "farm_plots")
public class FarmPlot {

    @Id
    private UUID id;

    @Column(name = "farm_id", nullable = false)
    private UUID farmId;

    @Column(name = "plot_name", nullable = false, length = 80)
    private String plotName;

    @Column(name = "area_acres", nullable = false, precision = 10, scale = 2)
    private BigDecimal areaAcres;

    @Column(name = "crop_name", length = 80)
    private String cropName;

    @Column(name = "crop_variety", length = 80)
    private String cropVariety;

    @Column(name = "sowing_date")
    private LocalDate sowingDate;

    @Column(name = "growth_stage", length = 60)
    private String growthStage;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected FarmPlot() {}

    public FarmPlot(UUID farmId, String plotName, BigDecimal areaAcres, String cropName, String cropVariety, LocalDate sowingDate, String growthStage) {
        if (areaAcres == null || areaAcres.signum() <= 0) {
            throw new IllegalArgumentException("Plot area must be greater than zero.");
        }
        this.id = UUID.randomUUID();
        this.farmId = farmId;
        this.plotName = plotName.trim();
        this.areaAcres = areaAcres;
        this.cropName = cropName;
        this.cropVariety = cropVariety;
        this.sowingDate = sowingDate;
        this.growthStage = growthStage;
        this.createdAt = Instant.now();
        this.updatedAt = Instant.now();
    }

    public UUID getId() { return id; }
    public UUID getFarmId() { return farmId; }
    public String getPlotName() { return plotName; }
    public BigDecimal getAreaAcres() { return areaAcres; }
    public String getCropName() { return cropName; }
    public String getCropVariety() { return cropVariety; }
    public LocalDate getSowingDate() { return sowingDate; }
    public String getGrowthStage() { return growthStage; }
}
