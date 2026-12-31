package com.letsagri.advisory;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "advisory_questions")
public class AdvisoryQuestion {

    public enum Status { OPEN, ASSIGNED, ANSWERED, CLOSED }

    @Id
    private UUID id;

    @Column(name = "farmer_user_id", nullable = false)
    private UUID farmerUserId;

    @Column(name = "crop_name", nullable = false, length = 80)
    private String cropName;

    @Column(nullable = false, length = 180)
    private String subject;

    @Column(name = "question_body", nullable = false, columnDefinition = "TEXT")
    private String questionBody;

    @Column(length = 80)
    private String state;

    @Column(length = 80)
    private String district;

    @Column(name = "assigned_expert_id")
    private UUID assignedExpertId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 24)
    private Status status;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected AdvisoryQuestion() {}

    public AdvisoryQuestion(UUID farmerUserId, String cropName, String subject, String questionBody, String state, String district) {
        this.id = UUID.randomUUID();
        this.farmerUserId = farmerUserId;
        this.cropName = cropName.trim();
        this.subject = subject.trim();
        this.questionBody = questionBody.trim();
        this.state = state;
        this.district = district;
        this.status = Status.OPEN;
        this.createdAt = Instant.now();
        this.updatedAt = Instant.now();
    }

    public UUID getId() { return id; }
    public UUID getFarmerUserId() { return farmerUserId; }
    public String getCropName() { return cropName; }
    public String getSubject() { return subject; }
    public String getQuestionBody() { return questionBody; }
    public String getState() { return state; }
    public String getDistrict() { return district; }
    public Status getStatus() { return status; }
    public void setStatus(Status status) { this.status = status; this.updatedAt = Instant.now(); }
    public Instant getCreatedAt() { return createdAt; }
}
