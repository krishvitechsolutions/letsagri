package com.letsagri.content;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "contact_enquiries")
public class ContactEnquiry {

    public enum EnquiryType { FARMER, BUSINESS, BUYER, EXPERT, PARTNER, GENERAL }
    public enum Status { NEW, IN_REVIEW, RESOLVED, SPAM }

    @Id
    private UUID id;

    @Column(name = "full_name", nullable = false, length = 120)
    private String fullName;

    @Column(name = "phone_or_email", nullable = false, length = 160)
    private String phoneOrEmail;

    @Column(length = 80)
    private String state;

    @Enumerated(EnumType.STRING)
    @Column(name = "enquiry_type", nullable = false, length = 30)
    private EnquiryType enquiryType;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String message;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private Status status;

    @Column(name = "triage_note", length = 500)
    private String triageNote;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected ContactEnquiry() {}

    public ContactEnquiry(String fullName, String phoneOrEmail, String state, EnquiryType enquiryType, String message) {
        this.id = UUID.randomUUID();
        this.fullName = fullName;
        this.phoneOrEmail = phoneOrEmail;
        this.state = state;
        this.enquiryType = enquiryType;
        this.message = message;
        this.status = Status.NEW;
        this.createdAt = Instant.now();
        this.updatedAt = Instant.now();
    }

    public UUID getId() { return id; }
    public String getFullName() { return fullName; }
    public String getPhoneOrEmail() { return phoneOrEmail; }
    public String getState() { return state; }
    public EnquiryType getEnquiryType() { return enquiryType; }
    public String getMessage() { return message; }
    public Status getStatus() { return status; }
    public void setStatus(Status status) { this.status = status; }
    public String getTriageNote() { return triageNote; }
    public void setTriageNote(String triageNote) { this.triageNote = triageNote; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(Instant updatedAt) { this.updatedAt = updatedAt; }
}
