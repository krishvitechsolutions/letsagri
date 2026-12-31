package com.letsagri.farmer;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "farmer_profiles")
public class FarmerProfile {

    public enum Visibility { PRIVATE, COMMUNITY, PUBLIC_MINIMAL }

    @Id
    private UUID id;

    @Column(name = "user_id", nullable = false, unique = true)
    private UUID userId;

    @Column(nullable = false, length = 80)
    private String state;

    @Column(nullable = false, length = 80)
    private String district;

    @Column(name = "village_or_town", length = 120)
    private String villageOrTown;

    @Enumerated(EnumType.STRING)
    @Column(name = "profile_visibility", nullable = false, length = 24)
    private Visibility profileVisibility;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected FarmerProfile() {}

    public FarmerProfile(UUID userId, String state, String district, String villageOrTown, Visibility visibility) {
        this.id = UUID.randomUUID();
        this.userId = userId;
        this.state = state.trim();
        this.district = district.trim();
        this.villageOrTown = villageOrTown;
        this.profileVisibility = visibility == null ? Visibility.PRIVATE : visibility;
        this.createdAt = Instant.now();
        this.updatedAt = Instant.now();
    }

    public UUID getId() { return id; }
    public UUID getUserId() { return userId; }
    public String getState() { return state; }
    public void setState(String state) { this.state = state; this.updatedAt = Instant.now(); }
    public String getDistrict() { return district; }
    public void setDistrict(String district) { this.district = district; this.updatedAt = Instant.now(); }
    public String getVillageOrTown() { return villageOrTown; }
    public void setVillageOrTown(String villageOrTown) { this.villageOrTown = villageOrTown; this.updatedAt = Instant.now(); }
    public Visibility getProfileVisibility() { return profileVisibility; }
    public void setProfileVisibility(Visibility profileVisibility) { this.profileVisibility = profileVisibility; this.updatedAt = Instant.now(); }
}
