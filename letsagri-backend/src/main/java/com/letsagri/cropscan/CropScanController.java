package com.letsagri.cropscan;

import com.letsagri.admin.AdminAuditService;
import com.letsagri.shared.ResourceNotFoundException;
import com.letsagri.shared.StorageUploadService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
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
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1")
public class CropScanController {

    public interface CaseRepo extends JpaRepository<CropScanCase, UUID> {
        List<CropScanCase> findByFarmerUserIdOrderByCreatedAtDesc(UUID farmerUserId);
    }

    public interface ResultRepo extends JpaRepository<AiScanResult, UUID> {
        Optional<AiScanResult> findByScanCaseId(UUID scanCaseId);
    }

    public interface ReviewRepo extends JpaRepository<ExpertScanReview, UUID> {
        List<ExpertScanReview> findByScanCaseIdOrderByReviewedAtDesc(UUID scanCaseId);
    }

    private final CaseRepo caseRepo;
    private final ResultRepo resultRepo;
    private final ReviewRepo reviewRepo;
    private final CropScanPolicyEngine policyEngine;
    private final AdminAuditService auditService;
    private final StorageUploadService storageUploadService;

    public CropScanController(
        CaseRepo caseRepo,
        ResultRepo resultRepo,
        ReviewRepo reviewRepo,
        CropScanPolicyEngine policyEngine,
        AdminAuditService auditService,
        StorageUploadService storageUploadService
    ) {
        this.caseRepo = caseRepo;
        this.resultRepo = resultRepo;
        this.reviewRepo = reviewRepo;
        this.policyEngine = policyEngine;
        this.auditService = auditService;
        this.storageUploadService = storageUploadService;
    }

    public record CreateScanRequest(
        UUID farmPlotId,
        @NotBlank @Size(max = 80) String cropName,
        String variety,
        String growthStage,
        String state,
        String district,
        @Size(max = 600) String symptomsNote,
        boolean trainingConsentGranted
    ) {}

    public record CompleteScanRequest(
        boolean imageQualityOk,
        int simulatedConfidencePct,
        String simulatedLabel,
        boolean highRisk
    ) {}

    public record ExpertReviewRequest(
        @NotBlank @Size(max = 800) String expertAssessment,
        boolean overrideApplied,
        @Size(max = 300) String sources
    ) {}

    @PostMapping("/crop-scans")
    @Transactional
    public ResponseEntity<Map<String, Object>> createScan(@Valid @RequestBody CreateScanRequest req, Authentication auth) {
        UUID farmerId = requireUserUuid(auth);
        var saved = caseRepo.save(new CropScanCase(
            farmerId, req.farmPlotId(), req.cropName(), req.variety(),
            req.growthStage(), req.state(), req.district(), req.symptomsNote(),
            req.trainingConsentGranted()
        ));
        return ResponseEntity.status(HttpStatus.CREATED).body(Map.of(
            "scanCase", saved,
            "signedUploadSpec", storageUploadService.createUploadTarget("crop-scans", farmerId.toString(), saved.getId() + ".jpg")
        ));
    }

    @PostMapping("/crop-scans/{scanId}/complete")
    @Transactional
    public AiScanResult completeAndScreen(
        @PathVariable UUID scanId,
        @RequestBody CompleteScanRequest req,
        Authentication auth
    ) {
        var scan = assertOwnerOrAdmin(scanId, auth);
        var result = policyEngine.evaluate(
            scanId, scan.getCropName(), req.imageQualityOk(),
            req.simulatedConfidencePct(), req.simulatedLabel(), req.highRisk()
        );
        resultRepo.findByScanCaseId(scanId).ifPresent(existing -> {
            throw new IllegalArgumentException("Scan case already screened.");
        });
        var saved = resultRepo.save(result);
        scan.setStatus(result.getDecision() == AiScanResult.Decision.ESCALATE_TO_EXPERT
            ? CropScanCase.Status.ESCALATED
            : CropScanCase.Status.COMPLETED);
        caseRepo.save(scan);
        return saved;
    }

    @GetMapping("/crop-scans")
    public List<CropScanCase> listMine(Authentication auth) {
        return caseRepo.findByFarmerUserIdOrderByCreatedAtDesc(requireUserUuid(auth));
    }

    @GetMapping("/crop-scans/{scanId}")
    public Map<String, Object> getDetail(@PathVariable UUID scanId, Authentication auth) {
        var scan = assertOwnerOrAdmin(scanId, auth);
        var map = new java.util.LinkedHashMap<String, Object>();
        map.put("scanCase", scan);
        map.put("aiResult", resultRepo.findByScanCaseId(scanId).orElse(null));
        map.put("expertReviews", reviewRepo.findByScanCaseIdOrderByReviewedAtDesc(scanId));
        return map;
    }

    @PostMapping("/crop-scans/{scanId}/expert-review")
    @Transactional
    public CropScanCase requestEscalation(@PathVariable UUID scanId, Authentication auth) {
        var scan = assertOwnerOrAdmin(scanId, auth);
        scan.setStatus(CropScanCase.Status.ESCALATED);
        return caseRepo.save(scan);
    }

    @PostMapping("/admin/crop-scans/{scanId}/review")
    @PreAuthorize("hasRole('ADMIN')")
    @Transactional
    public ExpertScanReview recordExpertReview(
        @PathVariable UUID scanId,
        @Valid @RequestBody ExpertReviewRequest req,
        Authentication auth
    ) {
        var scan = caseRepo.findById(scanId).orElseThrow(() -> new ResourceNotFoundException("Scan case not found"));
        String originalAi = resultRepo.findByScanCaseId(scanId)
            .map(AiScanResult::getCandidateIssue)
            .orElse("No AI screening recorded");

        // Preserve original AI result untouched in ai_scan_results; append expert review separately.
        var review = reviewRepo.save(new ExpertScanReview(
            scanId, auth.getName(), originalAi, req.expertAssessment(), req.overrideApplied(), req.sources()
        ));
        scan.setStatus(CropScanCase.Status.EXPERT_REVIEWED);
        caseRepo.save(scan);

        auditService.record(
            auth.getName(),
            "EXPERT_SCAN_REVIEW",
            "CROP_SCAN_CASE",
            scanId.toString(),
            "Expert review recorded (override=" + req.overrideApplied() + ")"
        );
        return review;
    }

    private CropScanCase assertOwnerOrAdmin(UUID scanId, Authentication auth) {
        var scan = caseRepo.findById(scanId).orElseThrow(() -> new ResourceNotFoundException("Scan case not found"));
        boolean isAdmin = auth != null && auth.getAuthorities().stream().anyMatch(a -> "ROLE_ADMIN".equals(a.getAuthority()));
        if (!isAdmin && (auth == null || !scan.getFarmerUserId().toString().equals(auth.getName()))) {
            throw new AccessDeniedException("Private crop scan cases can only be accessed by their owner.");
        }
        return scan;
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
