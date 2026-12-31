package com.letsagri.marketplace;

import com.letsagri.admin.AdminAuditService;
import com.letsagri.business.BusinessController;
import com.letsagri.business.BusinessProfile;
import com.letsagri.content.ContentRepositories;
import com.letsagri.shared.ResourceNotFoundException;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

/**
 * Listings & Direct Enquiries marketplace (NO checkout, payment collection, or logistics in launch model).
 * Restricted categories enforce verified business approval on the server.
 */
@RestController
@RequestMapping("/api/v1")
public class MarketplaceController {

    public interface ListingRepo extends JpaRepository<Listing, UUID> {
        List<Listing> findByStatusOrderByCreatedAtDesc(Listing.Status status);
        List<Listing> findAllByOrderByCreatedAtDesc();
    }

    public interface EnquiryRepo extends JpaRepository<BuyerEnquiry, UUID> {
        List<BuyerEnquiry> findByListingIdOrderByCreatedAtDesc(UUID listingId);
    }

    public interface ResponseRepo extends JpaRepository<SellerResponse, UUID> {
        List<SellerResponse> findByEnquiryIdOrderByCreatedAtAsc(UUID enquiryId);
    }

    public interface ReportRepo extends JpaRepository<ListingReport, UUID> {}

    private final ListingRepo listingRepo;
    private final EnquiryRepo enquiryRepo;
    private final ResponseRepo responseRepo;
    private final ReportRepo reportRepo;
    private final ContentRepositories.CategoryRepo categoryRepo;
    private final BusinessController.Repo businessRepo;
    private final AdminAuditService auditService;

    public MarketplaceController(
        ListingRepo listingRepo,
        EnquiryRepo enquiryRepo,
        ResponseRepo responseRepo,
        ReportRepo reportRepo,
        ContentRepositories.CategoryRepo categoryRepo,
        BusinessController.Repo businessRepo,
        AdminAuditService auditService
    ) {
        this.listingRepo = listingRepo;
        this.enquiryRepo = enquiryRepo;
        this.responseRepo = responseRepo;
        this.reportRepo = reportRepo;
        this.categoryRepo = categoryRepo;
        this.businessRepo = businessRepo;
        this.auditService = auditService;
    }

    public record CreateListingRequest(
        @NotBlank @Size(max = 140) String sellerName,
        @NotBlank String categorySlug,
        @NotBlank @Size(max = 160) String titleEn,
        String titleHi,
        String varietyOrSpec,
        @NotBlank @Size(max = 800) String description,
        @NotNull @Positive BigDecimal quantity,
        @NotBlank @Size(max = 40) String unit,
        @NotNull @Positive BigDecimal expectedPriceInr,
        String season,
        @NotBlank @Size(max = 80) String state,
        @NotBlank @Size(max = 80) String district,
        String complianceRef
    ) {}

    public record CreateEnquiryRequest(
        @NotNull UUID listingId,
        @NotBlank @Size(max = 120) String buyerName,
        @NotBlank @Size(max = 160) String buyerContact,
        BigDecimal quantityRequested,
        @NotBlank @Size(min = 5, max = 1000) String message
    ) {}

    public record ReplyRequest(@NotBlank @Size(min = 2, max = 1000) String responseText) {}

    public record ReportListingRequest(
        @NotNull ListingReport.Reason reason,
        @Size(max = 500) String details
    ) {}

    public record ListingStatusRequest(@NotNull Listing.Status status) {}

    @GetMapping("/public/marketplace/listings")
    public List<Listing> publicListings(
        @RequestParam(required = false) String category,
        @RequestParam(required = false) String state,
        @RequestParam(required = false) String q
    ) {
        return listingRepo.findByStatusOrderByCreatedAtDesc(Listing.Status.APPROVED).stream()
            .filter(l -> category == null || category.isBlank() || l.getCategorySlug().equalsIgnoreCase(category.trim()))
            .filter(l -> state == null || state.isBlank() || l.getState().equalsIgnoreCase(state.trim()))
            .filter(l -> {
                if (q == null || q.isBlank()) return true;
                String needle = q.trim().toLowerCase();
                return l.getTitleEn().toLowerCase().contains(needle)
                    || l.getTitleHi().toLowerCase().contains(needle)
                    || l.getDistrict().toLowerCase().contains(needle);
            })
            .toList();
    }

    @PostMapping("/marketplace/listings")
    @Transactional
    public ResponseEntity<Listing> createListing(@Valid @RequestBody CreateListingRequest req, Authentication auth) {
        UUID sellerId = requireUserUuid(auth);
        var category = categoryRepo.findAllByOrderByDisplayOrderAsc().stream()
            .filter(c -> c.isActive() && c.getSlug().equalsIgnoreCase(req.categorySlug().trim()))
            .findFirst()
            .orElseThrow(() -> new IllegalArgumentException("Unknown or inactive product category."));

        Listing.SellerType sellerType = Listing.SellerType.FARMER;
        if (category.isRequiresApproval()) {
            var biz = businessRepo.findByUserId(sellerId);
            if (biz.isEmpty() || biz.get().getVerificationStatus() != BusinessProfile.VerificationStatus.APPROVED) {
                throw new AccessDeniedException("Verified business approval is required to list in category '" + category.getSlug() + "'.");
            }
            sellerType = Listing.SellerType.VERIFIED_BUSINESS;
        }

        var saved = listingRepo.save(new Listing(
            sellerId, req.sellerName(), sellerType, category.getSlug(),
            req.titleEn(), req.titleHi(), req.varietyOrSpec(), req.description(),
            req.quantity(), req.unit(), req.expectedPriceInr(), req.season(),
            req.state(), req.district(), req.complianceRef()
        ));
        return ResponseEntity.status(HttpStatus.CREATED).body(saved);
    }

    @PostMapping("/marketplace/enquiries")
    @Transactional
    public ResponseEntity<BuyerEnquiry> sendEnquiry(@Valid @RequestBody CreateEnquiryRequest req, Authentication auth) {
        UUID buyerId = requireUserUuid(auth);
        var listing = listingRepo.findById(req.listingId())
            .orElseThrow(() -> new ResourceNotFoundException("Listing not found"));
        if (listing.getStatus() != Listing.Status.APPROVED) {
            throw new IllegalArgumentException("Enquiries can only be sent on active approved listings.");
        }
        var saved = enquiryRepo.save(new BuyerEnquiry(
            listing.getId(), buyerId, req.buyerName(), req.buyerContact(), req.quantityRequested(), req.message()
        ));
        return ResponseEntity.status(HttpStatus.CREATED).body(saved);
    }

    @PostMapping("/marketplace/enquiries/{id}/reply")
    @Transactional
    public ResponseEntity<SellerResponse> replyToEnquiry(
        @PathVariable UUID id,
        @Valid @RequestBody ReplyRequest req,
        Authentication auth
    ) {
        UUID callerId = requireUserUuid(auth);
        var enquiry = enquiryRepo.findById(id).orElseThrow(() -> new ResourceNotFoundException("Enquiry not found"));
        var listing = listingRepo.findById(enquiry.getListingId())
            .orElseThrow(() -> new ResourceNotFoundException("Listing not found"));
        if (listing.getSellerUserId() == null || !listing.getSellerUserId().equals(callerId)) {
            throw new AccessDeniedException("Only the listing seller can reply to this enquiry.");
        }
        enquiry.setStatus(BuyerEnquiry.Status.RESPONDED);
        enquiryRepo.save(enquiry);
        var saved = responseRepo.save(new SellerResponse(id, callerId, req.responseText()));
        return ResponseEntity.status(HttpStatus.CREATED).body(saved);
    }

    @PostMapping("/marketplace/listings/{id}/report")
    @Transactional
    public ResponseEntity<ListingReport> reportListing(
        @PathVariable UUID id,
        @Valid @RequestBody ReportListingRequest req,
        Authentication auth
    ) {
        UUID reporterId = requireUserUuid(auth);
        listingRepo.findById(id).orElseThrow(() -> new ResourceNotFoundException("Listing not found"));
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(reportRepo.save(new ListingReport(id, reporterId, req.reason(), req.details())));
    }

    @GetMapping("/admin/marketplace/listings")
    @PreAuthorize("hasRole('ADMIN')")
    public List<Listing> adminListAll() {
        return listingRepo.findAllByOrderByCreatedAtDesc();
    }

    @PatchMapping("/admin/marketplace/listings/{id}/status")
    @PreAuthorize("hasRole('ADMIN')")
    @Transactional
    public Listing updateStatus(
        @PathVariable UUID id,
        @Valid @RequestBody ListingStatusRequest req,
        Authentication auth
    ) {
        var listing = listingRepo.findById(id).orElseThrow(() -> new ResourceNotFoundException("Listing not found"));
        listing.setStatus(req.status());
        listingRepo.save(listing);
        auditService.record(
            auth.getName(),
            "LISTING_STATUS_UPDATED",
            "LISTING",
            id.toString(),
            "Set listing '" + listing.getTitleEn() + "' to " + req.status()
        );
        return listing;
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
