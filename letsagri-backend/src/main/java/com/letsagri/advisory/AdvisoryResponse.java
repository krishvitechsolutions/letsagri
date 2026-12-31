package com.letsagri.advisory;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "advisory_responses")
public class AdvisoryResponse {

    @Id
    private UUID id;

    @Column(name = "question_id", nullable = false)
    private UUID questionId;

    @Column(name = "expert_user_id")
    private UUID expertUserId;

    @Column(name = "responder_label", nullable = false, length = 160)
    private String responderLabel;

    @Column(name = "response_body", nullable = false, columnDefinition = "TEXT")
    private String responseBody;

    @Column(name = "evidence_sources", nullable = false, length = 400)
    private String evidenceSources;

    @Column(name = "limitations_note", nullable = false, length = 400)
    private String limitationsNote;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    protected AdvisoryResponse() {}

    public AdvisoryResponse(UUID questionId, UUID expertUserId, String responderLabel,
                            String responseBody, String evidenceSources, String limitationsNote) {
        this.id = UUID.randomUUID();
        this.questionId = questionId;
        this.expertUserId = expertUserId;
        this.responderLabel = responderLabel;
        this.responseBody = responseBody.trim();
        this.evidenceSources = evidenceSources.trim();
        this.limitationsNote = limitationsNote.trim();
        this.createdAt = Instant.now();
    }

    public UUID getId() { return id; }
    public UUID getQuestionId() { return questionId; }
    public String getResponderLabel() { return responderLabel; }
    public String getResponseBody() { return responseBody; }
    public String getEvidenceSources() { return evidenceSources; }
    public String getLimitationsNote() { return limitationsNote; }
    public Instant getCreatedAt() { return createdAt; }
}
