package com.letsagri.admin;

import com.letsagri.content.Article;
import com.letsagri.content.ContactEnquiry;
import com.letsagri.content.ContentRepositories;
import com.letsagri.content.ProductCategory;
import com.letsagri.shared.ResourceNotFoundException;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/admin")
@PreAuthorize("hasRole('ADMIN')")
public class AdminCmsController {

    private static final UUID DEFAULT_SETTINGS_ID = UUID.fromString("00000000-0000-0000-0000-000000000001");

    private final ContentRepositories.SettingsRepo settingsRepo;
    private final ContentRepositories.ArticleRepo articleRepo;
    private final ContentRepositories.CategoryRepo categoryRepo;
    private final ContentRepositories.EnquiryRepo enquiryRepo;
    private final AdminAuditService auditService;

    public AdminCmsController(
        ContentRepositories.SettingsRepo settingsRepo,
        ContentRepositories.ArticleRepo articleRepo,
        ContentRepositories.CategoryRepo categoryRepo,
        ContentRepositories.EnquiryRepo enquiryRepo,
        AdminAuditService auditService
    ) {
        this.settingsRepo = settingsRepo;
        this.articleRepo = articleRepo;
        this.categoryRepo = categoryRepo;
        this.enquiryRepo = enquiryRepo;
        this.auditService = auditService;
    }

    public record UpdateSiteConfigRequest(
        @NotBlank @Size(max = 80) String brandName,
        @NotBlank @Size(max = 240) String taglineEn,
        @NotBlank @Size(max = 240) String taglineHi,
        @NotBlank @Email String supportEmail,
        @NotBlank @Size(max = 40) String supportPhone,
        @NotBlank @Size(max = 200) String headquarters,
        @NotBlank @Size(max = 80) String ratingText,
        @NotBlank @Size(max = 80) String userCountText,
        @NotBlank String supportedLocales
    ) {}

    public record UpsertArticleRequest(
        @NotBlank @Size(max = 160) String slug,
        @NotBlank @Size(max = 10) String locale,
        @NotBlank @Size(max = 60) String category,
        @NotBlank @Size(max = 200) String title,
        @NotBlank @Size(max = 400) String summary,
        @NotBlank String body,
        @Size(max = 300) String sourceReference,
        @Size(max = 120) String reviewedBy,
        @NotNull Article.Status status
    ) {}

    public record UpsertCategoryRequest(
        @NotBlank @Size(max = 80) String slug,
        @NotBlank @Size(max = 100) String nameEn,
        @NotBlank @Size(max = 100) String nameHi,
        boolean requiresApproval,
        int displayOrder,
        boolean active
    ) {}

    public record UpdateEnquiryStatusRequest(
        @NotNull ContactEnquiry.Status status,
        @Size(max = 500) String note
    ) {}

    @PutMapping("/site-config")
    @Transactional
    public ResponseEntity<?> updateSiteConfig(@Valid @RequestBody UpdateSiteConfigRequest req, Authentication auth) {
        var settings = settingsRepo.findById(DEFAULT_SETTINGS_ID)
            .orElseThrow(() -> new ResourceNotFoundException("Site configuration not initialized"));
        settings.setBrandName(req.brandName().trim());
        settings.setTaglineEn(req.taglineEn().trim());
        settings.setTaglineHi(req.taglineHi().trim());
        settings.setSupportEmail(req.supportEmail().trim());
        settings.setSupportPhone(req.supportPhone().trim());
        settings.setHeadquarters(req.headquarters().trim());
        settings.setRatingText(req.ratingText().trim());
        settings.setUserCountText(req.userCountText().trim());
        settings.setSupportedLocales(req.supportedLocales().trim());
        settings.setUpdatedAt(Instant.now());
        settingsRepo.save(settings);
        auditService.record(auth.getName(), "UPDATE_SITE_CONFIG", "PLATFORM_SETTINGS", settings.getId().toString(),
            "Updated brand/site settings for " + settings.getBrandName());
        return ResponseEntity.ok(settings);
    }

    @GetMapping("/articles")
    public List<Article> allArticles() {
        return articleRepo.findAllByOrderByUpdatedAtDesc();
    }

    @PostMapping("/articles")
    @Transactional
    public ResponseEntity<Article> createArticle(@Valid @RequestBody UpsertArticleRequest req, Authentication auth) {
        var article = articleRepo.save(new Article(
            req.slug().trim(), req.locale().trim(), req.category().trim(), req.title().trim(),
            req.summary().trim(), req.body(), req.sourceReference(), req.reviewedBy(), req.status()
        ));
        auditService.record(auth.getName(), "CREATE_ARTICLE", "ARTICLE", article.getId().toString(),
            "Created article '" + article.getTitle() + "' (" + article.getStatus() + ")");
        return ResponseEntity.status(HttpStatus.CREATED).body(article);
    }

    @PutMapping("/articles/{id}")
    @Transactional
    public Article updateArticle(@PathVariable UUID id, @Valid @RequestBody UpsertArticleRequest req, Authentication auth) {
        var article = articleRepo.findById(id).orElseThrow(() -> new ResourceNotFoundException("Article not found"));
        article.setSlug(req.slug().trim());
        article.setLocale(req.locale().trim());
        article.setCategory(req.category().trim());
        article.setTitle(req.title().trim());
        article.setSummary(req.summary().trim());
        article.setBody(req.body());
        article.setSourceReference(req.sourceReference());
        article.setReviewedBy(req.reviewedBy());
        article.setStatus(req.status());
        article.setUpdatedAt(Instant.now());
        auditService.record(auth.getName(), "UPDATE_ARTICLE", "ARTICLE", id.toString(),
            "Updated article '" + article.getTitle() + "' (" + article.getStatus() + ")");
        return articleRepo.save(article);
    }

    @GetMapping("/categories")
    public List<ProductCategory> allCategories() {
        return categoryRepo.findAllByOrderByDisplayOrderAsc();
    }

    @PostMapping("/categories")
    @Transactional
    public ResponseEntity<ProductCategory> createCategory(@Valid @RequestBody UpsertCategoryRequest req, Authentication auth) {
        var cat = categoryRepo.save(new ProductCategory(
            req.slug().trim(), req.nameEn().trim(), req.nameHi().trim(),
            req.requiresApproval(), req.displayOrder(), req.active()
        ));
        auditService.record(auth.getName(), "CREATE_CATEGORY", "PRODUCT_CATEGORY", cat.getId().toString(),
            "Created configurable category '" + cat.getNameEn() + "'");
        return ResponseEntity.status(HttpStatus.CREATED).body(cat);
    }

    @GetMapping("/enquiries")
    public List<ContactEnquiry> enquiries(@RequestParam(required = false) ContactEnquiry.Status status) {
        return (status == null)
            ? enquiryRepo.findAllByOrderByCreatedAtDesc()
            : enquiryRepo.findByStatusOrderByCreatedAtDesc(status);
    }

    @PatchMapping("/enquiries/{id}/status")
    @Transactional
    public ContactEnquiry updateEnquiryStatus(@PathVariable UUID id, @Valid @RequestBody UpdateEnquiryStatusRequest req, Authentication auth) {
        var enquiry = enquiryRepo.findById(id).orElseThrow(() -> new ResourceNotFoundException("Enquiry not found"));
        enquiry.setStatus(req.status());
        enquiry.setTriageNote(req.note());
        enquiry.setUpdatedAt(Instant.now());
        auditService.record(auth.getName(), "TRIAGE_ENQUIRY", "CONTACT_ENQUIRY", id.toString(),
            "Updated enquiry status to " + req.status());
        return enquiryRepo.save(enquiry);
    }

    @GetMapping("/audit-events")
    public List<AdminAuditEvent> auditEvents() {
        return auditService.recent();
    }
}
