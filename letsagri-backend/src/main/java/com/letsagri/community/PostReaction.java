package com.letsagri.community;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "post_reactions")
public class PostReaction {

    public enum ReactionType { LIKE, HELPFUL }

    @Id
    private UUID id;

    @Column(name = "post_id", nullable = false)
    private UUID postId;

    @Column(name = "user_id", nullable = false)
    private UUID userId;

    @Enumerated(EnumType.STRING)
    @Column(name = "reaction_type", nullable = false, length = 20)
    private ReactionType reactionType;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    protected PostReaction() {}

    public PostReaction(UUID postId, UUID userId, ReactionType reactionType) {
        this.id = UUID.randomUUID();
        this.postId = postId;
        this.userId = userId;
        this.reactionType = reactionType;
        this.createdAt = Instant.now();
    }

    public UUID getId() { return id; }
    public UUID getPostId() { return postId; }
    public UUID getUserId() { return userId; }
    public ReactionType getReactionType() { return reactionType; }
}
