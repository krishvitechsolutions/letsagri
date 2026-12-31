package com.letsagri.community;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "community_memberships")
public class CommunityMembership {

    public enum MemberRole { OWNER, ADMIN, MODERATOR, MEMBER }
    public enum Status { ACTIVE, PENDING, REMOVED, BANNED }

    @Id
    private UUID id;

    @Column(name = "community_id", nullable = false)
    private UUID communityId;

    @Column(name = "user_id", nullable = false)
    private UUID userId;

    @Enumerated(EnumType.STRING)
    @Column(name = "member_role", nullable = false, length = 20)
    private MemberRole memberRole;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private Status status;

    @Column(name = "joined_at", nullable = false)
    private Instant joinedAt;

    protected CommunityMembership() {}

    public CommunityMembership(UUID communityId, UUID userId, MemberRole role, Status status) {
        this.id = UUID.randomUUID();
        this.communityId = communityId;
        this.userId = userId;
        this.memberRole = role;
        this.status = status;
        this.joinedAt = Instant.now();
    }

    public UUID getId() { return id; }
    public UUID getCommunityId() { return communityId; }
    public UUID getUserId() { return userId; }
    public MemberRole getMemberRole() { return memberRole; }
    public Status getStatus() { return status; }
    public void setStatus(Status status) { this.status = status; }
}
