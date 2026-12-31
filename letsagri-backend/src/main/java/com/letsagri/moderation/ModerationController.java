package com.letsagri.moderation;

import com.letsagri.admin.AdminAuditService;
import com.letsagri.community.CommunityController;
import com.letsagri.community.CommunityPost;
import com.letsagri.community.PostComment;
import com.letsagri.shared.ResourceNotFoundException;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1")
public class ModerationController {

    public interface ReportRepo extends JpaRepository<ModerationReport, UUID> {
        List<ModerationReport> findByStatusOrderByCreatedAtDesc(ModerationReport.Status status);
        List<ModerationReport> findAllByOrderByCreatedAtDesc();
    }

    private final ReportRepo reportRepo;
    private final CommunityController.PostRepo postRepo;
    private final CommunityController.CommentRepo commentRepo;
    private final AdminAuditService auditService;

    public ModerationController(
        ReportRepo reportRepo,
        CommunityController.PostRepo postRepo,
        CommunityController.CommentRepo commentRepo,
        AdminAuditService auditService
    ) {
        this.reportRepo = reportRepo;
        this.postRepo = postRepo;
        this.commentRepo = commentRepo;
        this.auditService = auditService;
    }

    public record CreateReportRequest(
        @NotNull ModerationReport.EntityType entityType,
        @NotNull UUID entityId,
        @NotNull ModerationReport.Reason reason,
        @Size(max = 500) String details
    ) {}

    public record DecisionRequest(
        @NotNull ModerationReport.Status status,
        @Size(max = 500) String note
    ) {}

    @PostMapping("/moderation/reports")
    @Transactional
    public ResponseEntity<ModerationReport> submitReport(@Valid @RequestBody CreateReportRequest req, Authentication auth) {
        if (auth == null) throw new SecurityException("Authentication required.");
        UUID reporterId;
        try {
            reporterId = UUID.fromString(auth.getName());
        } catch (IllegalArgumentException ex) {
            throw new AccessDeniedException("User UUID identity required to submit reports.");
        }
        var saved = reportRepo.save(new ModerationReport(reporterId, req.entityType(), req.entityId(), req.reason(), req.details()));
        return ResponseEntity.status(HttpStatus.CREATED).body(saved);
    }

    @GetMapping("/admin/moderation/reports")
    @PreAuthorize("hasRole('ADMIN')")
    public List<ModerationReport> listReports(@RequestParam(required = false) ModerationReport.Status status) {
        return (status == null)
            ? reportRepo.findAllByOrderByCreatedAtDesc()
            : reportRepo.findByStatusOrderByCreatedAtDesc(status);
    }

    @PatchMapping("/admin/moderation/reports/{id}/decision")
    @PreAuthorize("hasRole('ADMIN')")
    @Transactional
    public ModerationReport decide(
        @PathVariable UUID id,
        @Valid @RequestBody DecisionRequest req,
        Authentication auth
    ) {
        var report = reportRepo.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Report not found"));
        report.resolve(req.status(), auth.getName(), req.note());
        reportRepo.save(report);

        if (req.status() == ModerationReport.Status.ACTION_TAKEN) {
            if (report.getEntityType() == ModerationReport.EntityType.POST) {
                postRepo.findById(report.getEntityId()).ifPresent(p -> {
                    p.setStatus(CommunityPost.Status.REMOVED);
                    postRepo.save(p);
                });
            } else if (report.getEntityType() == ModerationReport.EntityType.COMMENT) {
                commentRepo.findById(report.getEntityId()).ifPresent(c -> {
                    c.setStatus(PostComment.Status.REMOVED);
                    commentRepo.save(c);
                });
            }
        }

        auditService.record(
            auth.getName(),
            "MODERATION_DECISION",
            "MODERATION_REPORT",
            id.toString(),
            "Resolved " + report.getEntityType() + " report (" + report.getReason() + ") -> " + req.status()
        );
        return report;
    }
}
