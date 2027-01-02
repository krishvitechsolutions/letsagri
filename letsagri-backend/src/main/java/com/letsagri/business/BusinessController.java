package com.letsagri.business;

import com.letsagri.shared.StorageUploadService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.Optional;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/businesses")
public class BusinessController {

    public interface Repo extends JpaRepository<BusinessProfile, UUID> {
        Optional<BusinessProfile> findByUserId(UUID userId);
    }

    private final Repo repo;
    private final StorageUploadService storageUploadService;

    public BusinessController(Repo repo, StorageUploadService storageUploadService) {
        this.repo = repo;
        this.storageUploadService = storageUploadService;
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
    public ResponseEntity<BusinessProfile> create(@Valid @RequestBody CreateBusinessRequest req, Authentication auth) {
        boolean isAdmin = auth != null && auth.getAuthorities().stream()
            .anyMatch(a -> "ROLE_ADMIN".equals(a.getAuthority()));
        if (!isAdmin && (auth == null || !req.userId().toString().equals(auth.getName()))) {
            throw new AccessDeniedException("Cannot create or modify another user's business profile.");
        }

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

    @PostMapping("/documents/upload-url")
    public StorageUploadService.SignedUploadSpec uploadSpec(@RequestParam String fileName, Authentication auth) {
        if (auth == null) throw new SecurityException("Authentication required.");
        return storageUploadService.createUploadTarget("business-docs", auth.getName(), fileName);
    }
}
