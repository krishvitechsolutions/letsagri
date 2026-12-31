package com.letsagri.advisory;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "training_sessions")
public class TrainingSession {

    public enum Mode { ONLINE, IN_PERSON }
    public enum Status { UPCOMING, COMPLETED, CANCELLED }

    @Id
    private UUID id;

    @Column(name = "title_en", nullable = false, length = 200)
    private String titleEn;

    @Column(name = "title_hi", nullable = false, length = 200)
    private String titleHi;

    @Column(nullable = false, length = 80)
    private String topic;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 24)
    private Mode mode;

    @Column(name = "session_date", nullable = false)
    private Instant sessionDate;

    @Column(nullable = false, length = 24)
    private String language;

    @Column(name = "host_name", nullable = false, length = 140)
    private String hostName;

    @Column(name = "sponsorship_disclosed", nullable = false)
    private boolean sponsorshipDisclosed;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 24)
    private Status status;

    protected TrainingSession() {}

    public UUID getId() { return id; }
    public String getTitleEn() { return titleEn; }
    public String getTitleHi() { return titleHi; }
    public String getTopic() { return topic; }
    public Mode getMode() { return mode; }
    public Instant getSessionDate() { return sessionDate; }
    public String getLanguage() { return language; }
    public String getHostName() { return hostName; }
    public boolean isSponsorshipDisclosed() { return sponsorshipDisclosed; }
    public Status getStatus() { return status; }
}
