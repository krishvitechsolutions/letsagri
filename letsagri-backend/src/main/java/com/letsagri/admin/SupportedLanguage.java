package com.letsagri.admin;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "supported_languages")
public class SupportedLanguage {

    public enum Status { LIVE, REVIEW, PLANNED }

    @Id
    @Column(length = 12)
    private String code;

    @Column(name = "display_name", nullable = false, length = 60)
    private String displayName;

    @Column(name = "native_name", nullable = false, length = 80)
    private String nativeName;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private Status status;

    @Column(name = "coverage_pct", nullable = false)
    private int coveragePct;

    @Column(name = "fallback_code", nullable = false, length = 12)
    private String fallbackCode;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected SupportedLanguage() {}

    public String getCode() { return code; }
    public String getDisplayName() { return displayName; }
    public String getNativeName() { return nativeName; }
    public Status getStatus() { return status; }
    public void setStatus(Status status) { this.status = status; this.updatedAt = Instant.now(); }
    public int getCoveragePct() { return coveragePct; }
    public void setCoveragePct(int pct) { this.coveragePct = Math.max(0, Math.min(100, pct)); this.updatedAt = Instant.now(); }
    public String getFallbackCode() { return fallbackCode; }
}
