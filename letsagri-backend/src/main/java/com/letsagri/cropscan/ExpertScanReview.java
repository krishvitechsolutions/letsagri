package com.letsagri.cropscan;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "expert_scan_reviews")
public class ExpertScanReview {

    @Id
    private UUID id;

    @Column(name = "scan_case_id", nullable = false)
    private UUID scanCaseId;

    @Column(nullable = false, length = 160)
    private String reviewer;

    @Column(name = "original_ai_issue", nullable = false, length = 160)
    private String originalAiIssue;

    @Column(name = "expert_assessment", nullable = false, length = 800)
    private String expertAssessment;

    @Column(name = "override_applied", nullable = false)
    private boolean overrideApplied;

    @Column(length = 300)
    private String sources;

    @Column(name = "reviewed_at", nullable = false)
    private Instant reviewedAt;

    protected ExpertScanReview() {}

    public ExpertScanReview(
        UUID scanCaseId, String reviewer, String originalAiIssue,
        String expertAssessment, boolean overrideApplied, String sources
    ) {
        this.id = UUID.randomUUID();
        this.scanCaseId = scanCaseId;
        this.reviewer = reviewer;
        this.originalAiIssue = originalAiIssue;
        this.expertAssessment = expertAssessment.trim();
        this.overrideApplied = overrideApplied;
        this.sources = sources;
        this.reviewedAt = Instant.now();
    }

    public UUID getId() { return id; }
    public UUID getScanCaseId() { return scanCaseId; }
    public String getReviewer() { return reviewer; }
    public String getOriginalAiIssue() { return originalAiIssue; }
    public String getExpertAssessment() { return expertAssessment; }
    public boolean isOverrideApplied() { return overrideApplied; }
    public String getSources() { return sources; }
    public Instant getReviewedAt() { return reviewedAt; }
}
