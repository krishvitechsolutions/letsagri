package com.letsagri.community;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "community_posts")
public class CommunityPost {

    public enum Status { ACTIVE, REMOVED }

    @Id
    private UUID id;

    @Column(name = "community_id", nullable = false)
    private UUID communityId;

    @Column(name = "author_user_id", nullable = false)
    private UUID authorUserId;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String body;

    @Column(name = "image_object_key", length = 400)
    private String imageObjectKey;

    @Column(name = "expert_verified", nullable = false)
    private boolean expertVerified;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private Status status;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected CommunityPost() {}

    public CommunityPost(UUID communityId, UUID authorUserId, String body, String imageObjectKey) {
        this.id = UUID.randomUUID();
        this.communityId = communityId;
        this.authorUserId = authorUserId;
        this.body = body.trim();
        this.imageObjectKey = imageObjectKey;
        // Peer discussions are never treated as verified agronomic advice unless reviewed.
        this.expertVerified = false;
        this.status = Status.ACTIVE;
        this.createdAt = Instant.now();
        this.updatedAt = Instant.now();
    }

    public UUID getId() { return id; }
    public UUID getCommunityId() { return communityId; }
    public UUID getAuthorUserId() { return authorUserId; }
    public String getBody() { return body; }
    public String getImageObjectKey() { return imageObjectKey; }
    public boolean isExpertVerified() { return expertVerified; }
    public Status getStatus() { return status; }
    public void setStatus(Status status) { this.status = status; this.updatedAt = Instant.now(); }
    public Instant getCreatedAt() { return createdAt; }
}
