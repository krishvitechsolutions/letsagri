package com.letsagri.farmer;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "farms")
public class Farm {

    @Id
    private UUID id;

    @Column(name = "farmer_profile_id", nullable = false)
    private UUID farmerProfileId;

    @Column(name = "farm_name", nullable = false, length = 120)
    private String farmName;

    @Column(name = "total_area_acres", nullable = false, precision = 10, scale = 2)
    private BigDecimal totalAreaAcres;

    @Column(name = "soil_type", length = 60)
    private String soilType;

    @Column(name = "irrigation_type", length = 60)
    private String irrigationType;

    @Column(length = 80)
    private String state;

    @Column(length = 80)
    private String district;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected Farm() {}

    public Farm(UUID farmerProfileId, String farmName, BigDecimal totalAreaAcres, String soilType, String irrigationType, String state, String district) {
        if (totalAreaAcres == null || totalAreaAcres.signum() <= 0) {
            throw new IllegalArgumentException("Farm area must be greater than zero.");
        }
        this.id = UUID.randomUUID();
        this.farmerProfileId = farmerProfileId;
        this.farmName = farmName.trim();
        this.totalAreaAcres = totalAreaAcres;
        this.soilType = soilType;
        this.irrigationType = irrigationType;
        this.state = state;
        this.district = district;
        this.createdAt = Instant.now();
        this.updatedAt = Instant.now();
    }

    public UUID getId() { return id; }
    public UUID getFarmerProfileId() { return farmerProfileId; }
    public String getFarmName() { return farmName; }
    public BigDecimal getTotalAreaAcres() { return totalAreaAcres; }
    public String getSoilType() { return soilType; }
    public String getIrrigationType() { return irrigationType; }
    public String getState() { return state; }
    public String getDistrict() { return district; }
}
