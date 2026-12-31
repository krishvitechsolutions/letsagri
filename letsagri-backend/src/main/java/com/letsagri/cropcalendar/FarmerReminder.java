package com.letsagri.cropcalendar;

import jakarta.persistence.*;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

@Entity
@Table(name = "farmer_reminders")
public class FarmerReminder {

    public enum Status { PENDING, COMPLETED, DISMISSED }
    public enum SourceType { CUSTOM, CALENDAR_TEMPLATE }

    @Id
    private UUID id;

    @Column(name = "user_id", nullable = false)
    private UUID userId;

    @Column(name = "farm_plot_id")
    private UUID farmPlotId;

    @Column(nullable = false, length = 180)
    private String title;

    @Column(length = 400)
    private String notes;

    @Column(name = "due_date", nullable = false)
    private LocalDate dueDate;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 24)
    private Status status;

    @Enumerated(EnumType.STRING)
    @Column(name = "source_type", nullable = false, length = 24)
    private SourceType sourceType;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected FarmerReminder() {}

    public FarmerReminder(UUID userId, UUID farmPlotId, String title, String notes, LocalDate dueDate, SourceType sourceType) {
        this.id = UUID.randomUUID();
        this.userId = userId;
        this.farmPlotId = farmPlotId;
        this.title = title.trim();
        this.notes = notes;
        this.dueDate = dueDate;
        this.status = Status.PENDING;
        this.sourceType = sourceType == null ? SourceType.CUSTOM : sourceType;
        this.createdAt = Instant.now();
        this.updatedAt = Instant.now();
    }

    public UUID getId() { return id; }
    public UUID getUserId() { return userId; }
    public UUID getFarmPlotId() { return farmPlotId; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title.trim(); this.updatedAt = Instant.now(); }
    public String getNotes() { return notes; }
    public void setNotes(String notes) { this.notes = notes; this.updatedAt = Instant.now(); }
    public LocalDate getDueDate() { return dueDate; }
    public void setDueDate(LocalDate dueDate) { this.dueDate = dueDate; this.updatedAt = Instant.now(); }
    public Status getStatus() { return status; }
    public void setStatus(Status status) { this.status = status; this.updatedAt = Instant.now(); }
    public SourceType getSourceType() { return sourceType; }
    public Instant getCreatedAt() { return createdAt; }
}
