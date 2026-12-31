package com.letsagri.content;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "faqs")
public class FaqItem {

    @Id
    private UUID id;

    @Column(nullable = false, length = 10)
    private String locale;

    @Column(nullable = false, length = 60)
    private String category;

    @Column(nullable = false, length = 320)
    private String question;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String answer;

    @Column(name = "display_order", nullable = false)
    private int displayOrder;

    @Column(nullable = false)
    private boolean published;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected FaqItem() {}

    public UUID getId() { return id; }
    public String getLocale() { return locale; }
    public String getCategory() { return category; }
    public String getQuestion() { return question; }
    public String getAnswer() { return answer; }
    public int getDisplayOrder() { return displayOrder; }
    public boolean isPublished() { return published; }
}
