package com.letsagri.admin;

import com.letsagri.business.BusinessController;
import com.letsagri.business.BusinessProfile;
import com.letsagri.identity.IdentityRepositories;
import com.letsagri.identity.VerificationRecord;
import com.letsagri.shared.ResourceNotFoundException;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/admin/verifications")
@PreAuthorize("hasRole('ADMIN')")
public class AdminVerificationController {

    private final IdentityRepositories.VerificationRepo verificationRepo;
    private final IdentityRepositories.UserRepo userRepo;
    private final BusinessController.Repo businessRepo;
    private final AdminAuditService auditService;

    public AdminVerificationController(
        IdentityRepositories.VerificationRepo verificationRepo,
        IdentityRepositories.UserRepo userRepo,
        BusinessController.Repo businessRepo,
        AdminAuditService auditService
    ) {
        this.verificationRepo = verificationRepo;
        this.userRepo = userRepo;
        this.businessRepo = businessRepo;
        this.auditService = auditService;
    }

    public record DecisionRequest(
        @NotNull VerificationRecord.Status status,
        @Size(max = 500) String reason,
        Instant validUntil
    ) {}

    @GetMapping
    public List<VerificationRecord> list(@RequestParam(required = false) VerificationRecord.Status status) {
        return (status == null)
            ? verificationRepo.findAllByOrderByCreatedAtDesc()
            : verificationRepo.findByStatusOrderByCreatedAtDesc(status);
    }

    @PatchMapping("/{id}/decision")
    @Transactional
    public VerificationRecord decide(
        @PathVariable UUID id,
        @Valid @RequestBody DecisionRequest req,
        Authentication auth
    ) {
        var record = verificationRepo.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Verification record not found"));

        record.decide(req.status(), auth.getName(), req.reason(), req.validUntil());
        verificationRepo.save(record);

        boolean badgeActive = record.isBadgeActive(Instant.now());
        userRepo.findById(record.getUserId()).ifPresent(user -> {
            user.setVerifiedBadge(badgeActive);
            userRepo.save(user);
        });

        if (record.getEntityType() == VerificationRecord.EntityType.BUSINESS) {
            businessRepo.findByUserId(record.getUserId()).ifPresent(biz -> {
                biz.setVerificationStatus(mapBusinessStatus(req.status()));
                businessRepo.save(biz);
            });
        }

        auditService.record(
            auth.getName(),
            "VERIFICATION_DECISION",
            "VERIFICATION_RECORD",
            id.toString(),
            "Set " + record.getEntityType() + " verification to " + req.status()
        );
        return record;
    }

    private BusinessProfile.VerificationStatus mapBusinessStatus(VerificationRecord.Status status) {
        return switch (status) {
            case APPROVED -> BusinessProfile.VerificationStatus.APPROVED;
            case REJECTED, EXPIRED -> BusinessProfile.VerificationStatus.REJECTED;
            case CHANGES_REQUESTED -> BusinessProfile.VerificationStatus.CHANGES_REQUESTED;
            default -> BusinessProfile.VerificationStatus.PENDING;
        };
    }
}
