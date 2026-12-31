package com.letsagri.community;

import com.letsagri.shared.ResourceNotFoundException;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1")
public class CommunityController {

    public interface CommunityRepo extends JpaRepository<Community, UUID> {
        List<Community> findByVisibilityAndStatusOrderByCreatedAtDesc(Community.Visibility visibility, Community.Status status);
    }

    public interface MembershipRepo extends JpaRepository<CommunityMembership, UUID> {
        Optional<CommunityMembership> findByCommunityIdAndUserId(UUID communityId, UUID userId);
    }

    public interface PostRepo extends JpaRepository<CommunityPost, UUID> {
        List<CommunityPost> findByCommunityIdAndStatusOrderByCreatedAtDesc(UUID communityId, CommunityPost.Status status);
    }

    public interface CommentRepo extends JpaRepository<PostComment, UUID> {
        List<PostComment> findByPostIdAndStatusOrderByCreatedAtAsc(UUID postId, PostComment.Status status);
    }

    public interface ReactionRepo extends JpaRepository<PostReaction, UUID> {
        boolean existsByPostIdAndUserIdAndReactionType(UUID postId, UUID userId, PostReaction.ReactionType reactionType);
        long countByPostId(UUID postId);
    }

    private final CommunityRepo communityRepo;
    private final MembershipRepo membershipRepo;
    private final PostRepo postRepo;
    private final CommentRepo commentRepo;
    private final ReactionRepo reactionRepo;

    public CommunityController(
        CommunityRepo communityRepo,
        MembershipRepo membershipRepo,
        PostRepo postRepo,
        CommentRepo commentRepo,
        ReactionRepo reactionRepo
    ) {
        this.communityRepo = communityRepo;
        this.membershipRepo = membershipRepo;
        this.postRepo = postRepo;
        this.commentRepo = commentRepo;
        this.reactionRepo = reactionRepo;
    }

    public record CreateCommunityRequest(
        @NotBlank @Size(min = 3, max = 120) String name,
        @NotBlank @Size(min = 10, max = 500) String description,
        @NotBlank @Size(max = 80) String cropOrTopic,
        String language,
        String region,
        @NotNull Community.Visibility visibility,
        String rules
    ) {}

    public record CreatePostRequest(
        @NotBlank @Size(min = 3, max = 2000) String body,
        @Size(max = 400) String imageObjectKey
    ) {}

    public record CreateCommentRequest(@NotBlank @Size(min = 1, max = 1000) String body) {}

    public record ReactRequest(@NotNull PostReaction.ReactionType reactionType) {}

    @GetMapping("/public/communities")
    public List<Community> publicDiscovery() {
        return communityRepo.findByVisibilityAndStatusOrderByCreatedAtDesc(Community.Visibility.PUBLIC, Community.Status.ACTIVE);
    }

    @PostMapping("/communities")
    @Transactional
    public ResponseEntity<Community> createCommunity(@Valid @RequestBody CreateCommunityRequest req, Authentication auth) {
        UUID userId = requireUserUuid(auth);
        var community = communityRepo.save(new Community(
            userId, req.name(), req.description(), req.cropOrTopic(),
            req.language(), req.region(), req.visibility(), req.rules()
        ));
        membershipRepo.save(new CommunityMembership(
            community.getId(), userId, CommunityMembership.MemberRole.OWNER, CommunityMembership.Status.ACTIVE
        ));
        return ResponseEntity.status(HttpStatus.CREATED).body(community);
    }

    @PostMapping("/communities/{id}/join")
    @Transactional
    public ResponseEntity<CommunityMembership> joinCommunity(@PathVariable UUID id, Authentication auth) {
        UUID userId = requireUserUuid(auth);
        var community = communityRepo.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Community not found"));
        var existing = membershipRepo.findByCommunityIdAndUserId(id, userId);
        if (existing.isPresent()) return ResponseEntity.ok(existing.get());

        var initialStatus = (community.getVisibility() == Community.Visibility.PUBLIC)
            ? CommunityMembership.Status.ACTIVE
            : CommunityMembership.Status.PENDING;
        var saved = membershipRepo.save(new CommunityMembership(
            id, userId, CommunityMembership.MemberRole.MEMBER, initialStatus
        ));
        return ResponseEntity.status(HttpStatus.CREATED).body(saved);
    }

    @GetMapping("/communities/{id}/posts")
    public List<CommunityPost> listPosts(@PathVariable UUID id, Authentication auth) {
        var community = communityRepo.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Community not found"));
        if (community.getVisibility() != Community.Visibility.PUBLIC) {
            assertActiveMemberOrAdmin(id, auth);
        }
        return postRepo.findByCommunityIdAndStatusOrderByCreatedAtDesc(id, CommunityPost.Status.ACTIVE);
    }

    @PostMapping("/communities/{id}/posts")
    @Transactional
    public ResponseEntity<CommunityPost> createPost(
        @PathVariable UUID id,
        @Valid @RequestBody CreatePostRequest req,
        Authentication auth
    ) {
        UUID userId = requireUserUuid(auth);
        communityRepo.findById(id).orElseThrow(() -> new ResourceNotFoundException("Community not found"));
        assertActiveMemberOrAdmin(id, auth);
        var saved = postRepo.save(new CommunityPost(id, userId, req.body(), req.imageObjectKey()));
        return ResponseEntity.status(HttpStatus.CREATED).body(saved);
    }

    @PostMapping("/posts/{postId}/comments")
    @Transactional
    public ResponseEntity<PostComment> addComment(
        @PathVariable UUID postId,
        @Valid @RequestBody CreateCommentRequest req,
        Authentication auth
    ) {
        UUID userId = requireUserUuid(auth);
        var post = postRepo.findById(postId).orElseThrow(() -> new ResourceNotFoundException("Post not found"));
        if (post.getStatus() != CommunityPost.Status.ACTIVE) {
            throw new IllegalArgumentException("Cannot comment on a removed post.");
        }
        return ResponseEntity.status(HttpStatus.CREATED).body(commentRepo.save(new PostComment(postId, userId, req.body())));
    }

    @PostMapping("/posts/{postId}/reactions")
    @Transactional
    public ResponseEntity<?> react(
        @PathVariable UUID postId,
        @Valid @RequestBody ReactRequest req,
        Authentication auth
    ) {
        UUID userId = requireUserUuid(auth);
        postRepo.findById(postId).orElseThrow(() -> new ResourceNotFoundException("Post not found"));
        if (!reactionRepo.existsByPostIdAndUserIdAndReactionType(postId, userId, req.reactionType())) {
            reactionRepo.save(new PostReaction(postId, userId, req.reactionType()));
        }
        return ResponseEntity.ok(java.util.Map.of("postId", postId, "totalReactions", reactionRepo.countByPostId(postId)));
    }

    private void assertActiveMemberOrAdmin(UUID communityId, Authentication auth) {
        if (auth == null) throw new SecurityException("Authentication required.");
        boolean isAdmin = auth.getAuthorities().stream().anyMatch(a -> "ROLE_ADMIN".equals(a.getAuthority()));
        if (isAdmin) return;
        UUID userId = requireUserUuid(auth);
        var member = membershipRepo.findByCommunityIdAndUserId(communityId, userId);
        if (member.isEmpty() || member.get().getStatus() != CommunityMembership.Status.ACTIVE) {
            throw new AccessDeniedException("Active community membership is required.");
        }
    }

    private UUID requireUserUuid(Authentication auth) {
        if (auth == null) throw new SecurityException("Authentication required.");
        try {
            return UUID.fromString(auth.getName());
        } catch (IllegalArgumentException ex) {
            throw new AccessDeniedException("User UUID identity required.");
        }
    }
}
