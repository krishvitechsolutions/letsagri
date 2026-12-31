package com.letsagri.admin;

import com.letsagri.advisory.AdvisoryController;
import com.letsagri.advisory.ExpertProfile;
import com.letsagri.community.CommunityController;
import com.letsagri.cropscan.CropScanCase;
import com.letsagri.cropscan.CropScanController;
import com.letsagri.farmer.FarmerController;
import com.letsagri.identity.IdentityRepositories;
import com.letsagri.marketplace.Listing;
import com.letsagri.marketplace.MarketplaceController;
import com.letsagri.moderation.Appeal;
import com.letsagri.moderation.ModerationController;
import com.letsagri.moderation.ModerationReport;
import com.letsagri.shared.ResourceNotFoundException;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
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

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1")
public class PlatformIntelligenceController {

    public interface LanguageRepo extends JpaRepository<SupportedLanguage, String> {
        List<SupportedLanguage> findAllByOrderByCoveragePctDescCodeAsc();
    }

    public interface AppealRepo extends JpaRepository<Appeal, UUID> {
        List<Appeal> findAllByOrderByCreatedAtDesc();
    }

    private final LanguageRepo languageRepo;
    private final AppealRepo appealRepo;
    private final IdentityRepositories.UserRepo userRepo;
    private final FarmerController.FarmRepo farmRepo;
    private final CommunityController.CommunityRepo communityRepo;
    private final MarketplaceController.ListingRepo listingRepo;
    private final MarketplaceController.EnquiryRepo enquiryRepo;
    private final CropScanController.CaseRepo scanRepo;
    private final AdvisoryController.ExpertRepo expertRepo;
    private final ModerationController.ReportRepo reportRepo;
    private final AdminAuditService auditService;

    public PlatformIntelligenceController(
        LanguageRepo languageRepo,
        AppealRepo appealRepo,
        IdentityRepositories.UserRepo userRepo,
        FarmerController.FarmRepo farmRepo,
        CommunityController.CommunityRepo communityRepo,
        MarketplaceController.ListingRepo listingRepo,
        MarketplaceController.EnquiryRepo enquiryRepo,
        CropScanController.CaseRepo scanRepo,
        AdvisoryController.ExpertRepo expertRepo,
        ModerationController.ReportRepo reportRepo,
        AdminAuditService auditService
    ) {
        this.languageRepo = languageRepo;
        this.appealRepo = appealRepo;
        this.userRepo = userRepo;
        this.farmRepo = farmRepo;
        this.communityRepo = communityRepo;
        this.listingRepo = listingRepo;
        this.enquiryRepo = enquiryRepo;
        this.scanRepo = scanRepo;
        this.expertRepo = expertRepo;
        this.reportRepo = reportRepo;
        this.auditService = auditService;
    }

    public record UpdateLanguageRequest(@NotNull SupportedLanguage.Status status, int coveragePct) {}

    public record CreateAppealRequest(
        @NotNull Appeal.EntityType entityType,
        @NotNull UUID entityId,
        @NotBlank @Size(min = 10, max = 600) String reason
    ) {}

    public record AppealDecisionRequest(@NotNull Appeal.Status status, @Size(max = 500) String note) {}

    @GetMapping("/public/languages")
    public List<SupportedLanguage> listLanguages() {
        return languageRepo.findAllByOrderByCoveragePctDescCodeAsc();
    }

    @PatchMapping("/admin/languages/{code}/status")
    @PreAuthorize("hasRole('ADMIN')")
    @Transactional
    public SupportedLanguage updateLanguage(
        @PathVariable String code,
        @Valid @RequestBody UpdateLanguageRequest req,
        Authentication auth
    ) {
        var lang = languageRepo.findById(code).orElseThrow(() -> new ResourceNotFoundException("Language not found"));
        lang.setStatus(req.status());
        lang.setCoveragePct(req.coveragePct());
        languageRepo.save(lang);
        auditService.record(auth.getName(), "LANGUAGE_STATUS_UPDATED", "SUPPORTED_LANGUAGE", code,
            "Set language " + code + " to " + req.status() + " (" + req.coveragePct() + "%)");
        return lang;
    }

    @PostMapping("/appeals")
    @Transactional
    public ResponseEntity<Appeal> submitAppeal(@Valid @RequestBody CreateAppealRequest req, Authentication auth) {
        if (auth == null) throw new SecurityException("Authentication required.");
        UUID userId;
        try {
            userId = UUID.fromString(auth.getName());
        } catch (IllegalArgumentException ex) {
            throw new AccessDeniedException("User UUID identity required to submit appeals.");
        }
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(appealRepo.save(new Appeal(userId, req.entityType(), req.entityId(), req.reason())));
    }

    @GetMapping("/admin/appeals")
    @PreAuthorize("hasRole('ADMIN')")
    public List<Appeal> listAppeals() {
        return appealRepo.findAllByOrderByCreatedAtDesc();
    }

    @PatchMapping("/admin/appeals/{id}/decision")
    @PreAuthorize("hasRole('ADMIN')")
    @Transactional
    public Appeal decideAppeal(
        @PathVariable UUID id,
        @Valid @RequestBody AppealDecisionRequest req,
        Authentication auth
    ) {
        var appeal = appealRepo.findById(id).orElseThrow(() -> new ResourceNotFoundException("Appeal not found"));
        appeal.resolve(req.status(), auth.getName(), req.note());
        appealRepo.save(appeal);
        auditService.record(auth.getName(), "APPEAL_DECISION", "APPEAL", id.toString(),
            "Resolved " + appeal.getEntityType() + " appeal -> " + req.status());
        return appeal;
    }

    /**
     * Non-PII aggregated platform KPIs computed directly from PostgreSQL tables.
     */
    @GetMapping("/admin/analytics/summary")
    @PreAuthorize("hasRole('ADMIN')")
    public Map<String, Object> analyticsSummary() {
        var kpis = new LinkedHashMap<String, Object>();
        kpis.put("totalUsers", userRepo.count());
        kpis.put("totalFarms", farmRepo.count());
        kpis.put("totalCommunities", communityRepo.count());
        kpis.put("approvedListings", listingRepo.findByStatusOrderByCreatedAtDesc(Listing.Status.APPROVED).size());
        kpis.put("totalBuyerEnquiries", enquiryRepo.count());
        kpis.put("totalCropScans", scanRepo.count());
        kpis.put("escalatedCropScans", scanRepo.findAll().stream().filter(s -> s.getStatus() == CropScanCase.Status.ESCALATED).count());
        kpis.put("verifiedExperts", expertRepo.findByVerificationStatusOrderByFullNameAsc(ExpertProfile.Status.APPROVED).size());
        kpis.put("openModerationReports", reportRepo.findByStatusOrderByCreatedAtDesc(ModerationReport.Status.OPEN).size());
        kpis.put("openAppeals", appealRepo.findAll().stream().filter(a -> a.getStatus() == Appeal.Status.OPEN).count());
        kpis.put("liveLanguages", languageRepo.findAll().stream().filter(l -> l.getStatus() == SupportedLanguage.Status.LIVE).count());
        return kpis;
    }
}
