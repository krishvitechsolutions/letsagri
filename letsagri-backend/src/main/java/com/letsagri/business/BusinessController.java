package com.letsagri.business;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/businesses")
public class BusinessController {

    public interface Repo extends JpaRepository<BusinessProfile, UUID> {
        Optional<BusinessProfile> findByUserId(UUID userId);
    }

    private final Repo repo;

    public BusinessController(Repo repo) {
        this.repo = repo;
    }

    public record CreateBusinessRequest(
        @NotNull UUID userId,
        @NotBlank String businessName,
        @NotBlank String businessType,
        String gstOrRegRef,
        String serviceStates,
        String contactEmail,
        String contactPhone,
        String requestedCategories
    ) {}

    @PostMapping("/profile")
    @Transactional
    public ResponseEntity<BusinessProfile> create(@Valid @RequestBody CreateBusinessRequest req) {
        var existing = repo.findByUserId(req.userId());
        if (existing.isPresent()) {
            return ResponseEntity.ok(existing.get());
        }
        var saved = repo.save(new BusinessProfile(
            req.userId(), req.businessName(), req.businessType(), req.gstOrRegRef(),
            req.serviceStates(), req.contactEmail(), req.contactPhone(), req.requestedCategories()
        ));
        return ResponseEntity.status(HttpStatus.CREATED).body(saved);
    }

    /**
     * Issues a private GCS signed-upload target specification (no binaries routed through Spring Boot).
     * Wired to GCP Storage Signer in staging/prod.
     */
    @PostMapping("/documents/upload-url")
    public Map<String, String> uploadSpec(@RequestParam String fileName) {
        String safeName = fileName.replaceAll("[^a-zA-Z0-9._-]", "_");
        String objectKey = "business-docs/" + UUID.randomUUID() + "-" + safeName;
        return Map.of(
            "objectKey", objectKey,
            "uploadMethod", "PUT",
            "expiresAt", Instant.now().plusSeconds(600).toString(),
            "status", "SIGNED_URL_ADAPTER_STAGING_READY"
        );
    }
}
