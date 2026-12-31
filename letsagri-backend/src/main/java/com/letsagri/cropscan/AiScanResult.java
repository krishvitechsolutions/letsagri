package com.letsagri.cropscan;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "ai_scan_results")
public class AiScanResult {

    public enum Decision {
        PRELIMINARY_OBSERVATION,
        REQUEST_BETTER_PHOTO,
        UNSUPPORTED_CROP,
        ESCALATE_TO_EXPERT
    }

    @Id
    private UUID id;

    @Column(name = "scan_case_id", nullable = false, unique = true)
    private UUID scanCaseId;

    @Column(name = "model_version", nullable = false, length = 60)
    private String modelVersion;

    @Column(name = "policy_version", nullable = false, length = 60)
    private String policyVersion;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 32)
    private Decision decision;

    @Column(name = "candidate_issue", nullable = false, length = 160)
    private String candidateIssue;

    @Column(name = "confidence_pct", nullable = false)
    private int confidencePct;

    @Column(name = "uncertainty_note", nullable = false, length = 400)
    private String uncertaintyNote;

    @Column(name = "safe_next_steps", nullable = false, length = 600)
    private String safeNextSteps;

    @Column(name = "allow_dosage_guidance", nullable = false)
    private boolean allowDosageGuidance;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    protected AiScanResult() {}

    public AiScanResult(
        UUID scanCaseId, String modelVersion, String policyVersion, Decision decision,
        String candidateIssue, int confidencePct, String uncertaintyNote, String safeNextSteps
    ) {
        this.id = UUID.randomUUID();
        this.scanCaseId = scanCaseId;
        this.modelVersion = modelVersion;
        this.policyVersion = policyVersion;
        this.decision = decision;
        this.candidateIssue = candidateIssue;
        this.confidencePct = Math.max(0, Math.min(100, confidencePct));
        this.uncertaintyNote = uncertaintyNote;
        this.safeNextSteps = safeNextSteps;
        // Hard safety invariant mirrored by DB CHECK (allow_dosage_guidance = false).
        this.allowDosageGuidance = false;
        this.createdAt = Instant.now();
    }

    public UUID getId() { return id; }
    public UUID getScanCaseId() { return scanCaseId; }
    public String getModelVersion() { return modelVersion; }
    public String getPolicyVersion() { return policyVersion; }
    public Decision getDecision() { return decision; }
    public String getCandidateIssue() { return candidateIssue; }
    public int getConfidencePct() { return confidencePct; }
    public String getUncertaintyNote() { return uncertaintyNote; }
    public String getSafeNextSteps() { return safeNextSteps; }
    public boolean isAllowDosageGuidance() { return allowDosageGuidance; }
    public Instant getCreatedAt() { return createdAt; }
}
