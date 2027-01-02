package com.letsagri.content;

import com.letsagri.shared.PageResponse;
import com.letsagri.shared.ResourceNotFoundException;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Arrays;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/public")
public class PublicContentController {

    private static final UUID DEFAULT_SETTINGS_ID = UUID.fromString("00000000-0000-0000-0000-000000000001");

    private final ContentRepositories.SettingsRepo settingsRepo;
    private final ContentRepositories.BannerRepo bannerRepo;
    private final ContentRepositories.ArticleRepo articleRepo;
    private final ContentRepositories.FaqRepo faqRepo;
    private final ContentRepositories.CategoryRepo categoryRepo;
    private final ContentRepositories.EnquiryRepo enquiryRepo;

    public PublicContentController(
        ContentRepositories.SettingsRepo settingsRepo,
        ContentRepositories.BannerRepo bannerRepo,
        ContentRepositories.ArticleRepo articleRepo,
        ContentRepositories.FaqRepo faqRepo,
        ContentRepositories.CategoryRepo categoryRepo,
        ContentRepositories.EnquiryRepo enquiryRepo
    ) {
        this.settingsRepo = settingsRepo;
        this.bannerRepo = bannerRepo;
        this.articleRepo = articleRepo;
        this.faqRepo = faqRepo;
        this.categoryRepo = categoryRepo;
        this.enquiryRepo = enquiryRepo;
    }

    public record SiteConfigDto(
        String brandName, String taglineEn, String taglineHi, String supportEmail,
        String supportPhone, String headquarters, String ratingText, String userCountText,
        List<String> supportedLocales, String marketplaceMode, String updatedAt
    ) {}

    public record EnquiryReceiptDto(UUID id, String status, String createdAt) {}

    public record CreateEnquiryRequest(
        @NotBlank @Size(min = 2, max = 120) String fullName,
        @NotBlank @Size(min = 5, max = 160) String phoneOrEmail,
        @Size(max = 80) String state,
        @NotNull ContactEnquiry.EnquiryType enquiryType,
        @NotBlank @Size(min = 10, max = 2000) String message
    ) {}

    @GetMapping("/site-config")
    public SiteConfigDto siteConfig() {
        var s = settingsRepo.findById(DEFAULT_SETTINGS_ID)
            .orElseThrow(() -> new ResourceNotFoundException("Site configuration not initialized"));
        return new SiteConfigDto(
            s.getBrandName(), s.getTaglineEn(), s.getTaglineHi(), s.getSupportEmail(),
            s.getSupportPhone(), s.getHeadquarters(), s.getRatingText(), s.getUserCountText(),
            Arrays.stream(s.getSupportedLocales().split(",")).map(String::trim).toList(),
            s.getMarketplaceMode(), s.getUpdatedAt().toString()
        );
    }

    @GetMapping("/banners")
    public List<CmsBanner> banners(@RequestParam(defaultValue = "en") String locale) {
        return bannerRepo.findByLocaleAndActiveTrueOrderByDisplayOrderAsc(normalizeLocale(locale));
    }

    @GetMapping("/articles")
    public PageResponse<Article> articles(
        @RequestParam(defaultValue = "en") String locale,
        @RequestParam(required = false) String category,
        @RequestParam(defaultValue = "0") int page,
        @RequestParam(defaultValue = "20") int size
    ) {
        var pageable = PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 50));
        String loc = normalizeLocale(locale);
        var result = (category != null && !category.isBlank())
            ? articleRepo.findByLocaleAndStatusAndCategoryOrderByUpdatedAtDesc(loc, Article.Status.PUBLISHED, category.trim(), pageable)
            : articleRepo.findByLocaleAndStatusOrderByUpdatedAtDesc(loc, Article.Status.PUBLISHED, pageable);
        return new PageResponse<>(result.getContent(), result.getNumber(), result.getSize(), result.getTotalElements(), result.getTotalPages());
    }

    @GetMapping("/faqs")
    public List<FaqItem> faqs(@RequestParam(defaultValue = "en") String locale) {
        return faqRepo.findByLocaleAndPublishedTrueOrderByDisplayOrderAsc(normalizeLocale(locale));
    }

    @GetMapping("/categories")
    public List<ProductCategory> categories() {
        return categoryRepo.findByActiveTrueOrderByDisplayOrderAsc();
    }

    @PostMapping("/enquiries")
    public ResponseEntity<EnquiryReceiptDto> submitEnquiry(@Valid @RequestBody CreateEnquiryRequest req) {
        var saved = enquiryRepo.save(new ContactEnquiry(
            req.fullName().trim(),
            req.phoneOrEmail().trim(),
            req.state() == null ? null : req.state().trim(),
            req.enquiryType(),
            req.message().trim()
        ));
        return ResponseEntity.status(HttpStatus.CREATED).body(
            new EnquiryReceiptDto(saved.getId(), saved.getStatus().name(), saved.getCreatedAt().toString())
        );
    }

    private String normalizeLocale(String locale) {
        return "hi".equalsIgnoreCase(locale) ? "hi" : "en";
    }
}
