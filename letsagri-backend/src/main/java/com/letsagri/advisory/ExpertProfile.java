package com.letsagri.advisory;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "expert_profiles")
public class ExpertProfile {

    public enum Status { PENDING, APPROVED, REJECTED }

    @Id
    private UUID id;

    @Column(name = "user_id", nullable = false, unique = true)
    private UUID userId;

    @Column(name = "full_name", nullable = false, length = 120)
    private String fullName;

    @Column(nullable = false, length = 200)
    private String qualification;

    @Column(nullable = false, length = 160)
    private String specialization;

    @Column(nullable = false, length = 200)
    private String regions;

    @Column(nullable = false, length = 80)
    private String languages;

    @Column(name = "response_sla_hours", nullable = false)
    private int responseSlaHours;

    @Enumerated(EnumType.STRING)
    @Column(name = "verification_status", nullable = false, length = 24)
    private Status verificationStatus;

    @Column(name = "disclosure_note", length = 300)
    private String disclosureNote;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected ExpertProfile() {}

    public ExpertProfile(UUID userId, String fullName, String qualification, String specialization,
                         String regions, String languages, int responseSlaHours, String disclosureNote) {
        this.id = UUID.randomUUID();
        this.userId = userId;
        this.fullName = fullName.trim();
        this.qualification = qualification.trim();
        this.specialization = specialization.trim();
        this.regions = regions.trim();
        this.languages = (languages == null || languages.isBlank()) ? "en,hi" : languages.trim();
        this.responseSlaHours = Math.max(4, Math.min(168, responseSlaHours));
        this.verificationStatus = Status.PENDING;
        this.disclosureNote = disclosureNote;
        this.createdAt = Instant.now();
        this.updatedAt = Instant.now();
    }

    public UUID getId() { return id; }
    public UUID getUserId() { return userId; }
    public String getFullName() { return fullName; }
    public String getQualification() { return qualification; }
    public String getSpecialization() { return specialization; }
    public String getRegions() { return regions; }
    public String getLanguages() { return languages; }
    public int getResponseSlaHours() { return responseSlaHours; }
    public Status getVerificationStatus() { return verificationStatus; }
    public void setVerificationStatus(Status status) { this.verificationStatus = status; this.updatedAt = Instant.now(); }
    public String getDisclosureNote() { return disclosureNote; }
}
