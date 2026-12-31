package com.letsagri.community;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "communities")
public class Community {

    public enum Visibility { PUBLIC, PRIVATE, INVITE_ONLY }
    public enum Status { ACTIVE, ARCHIVED }

    @Id
    private UUID id;

    @Column(name = "owner_user_id")
    private UUID ownerUserId;

    @Column(nullable = false, length = 120)
    private String name;

    @Column(nullable = false, length = 500)
    private String description;

    @Column(name = "crop_or_topic", nullable = false, length = 80)
    private String cropOrTopic;

    @Column(nullable = false, length = 16)
    private String language;

    @Column(nullable = false, length = 80)
    private String region;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private Visibility visibility;

    @Column(length = 600)
    private String rules;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private Status status;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected Community() {}

    public Community(UUID ownerUserId, String name, String description, String cropOrTopic,
                     String language, String region, Visibility visibility, String rules) {
        this.id = UUID.randomUUID();
        this.ownerUserId = ownerUserId;
        this.name = name.trim();
        this.description = description.trim();
        this.cropOrTopic = cropOrTopic.trim();
        this.language = language == null || language.isBlank() ? "en" : language.trim();
        this.region = region == null || region.isBlank() ? "India-wide" : region.trim();
        this.visibility = visibility == null ? Visibility.PUBLIC : visibility;
        this.rules = rules;
        this.status = Status.ACTIVE;
        this.createdAt = Instant.now();
        this.updatedAt = Instant.now();
    }

    public UUID getId() { return id; }
    public UUID getOwnerUserId() { return ownerUserId; }
    public String getName() { return name; }
    public String getDescription() { return description; }
    public String getCropOrTopic() { return cropOrTopic; }
    public String getLanguage() { return language; }
    public String getRegion() { return region; }
    public Visibility getVisibility() { return visibility; }
    public String getRules() { return rules; }
    public Status getStatus() { return status; }
    public Instant getCreatedAt() { return createdAt; }
}
