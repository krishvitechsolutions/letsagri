package com.letsagri.shared;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.Set;
import java.util.UUID;

/**
 * Private object-storage upload target adapter (zero raw binaries routed through Spring Boot).
 * Guards against path traversal and enforces allowed media/document extensions.
 * - Default (dev/CI): LocalStubStorageUploadService (letsagri.storage.provider=stub)
 * - Staging/Prod: GcsStorageUploadService (letsagri.storage.provider=gcs)
 */
public interface StorageUploadService {

    Set<String> ALLOWED_EXTENSIONS = Set.of("jpg", "jpeg", "png", "webp", "pdf");

    record SignedUploadSpec(
        String objectKey,
        String uploadUrl,
        String uploadMethod,
        String expiresAt,
        String provider,
        String bucketPolicy
    ) {}

    SignedUploadSpec createUploadTarget(String folder, String ownerId, String fileName);

    static String buildSafeObjectKey(String folder, String ownerId, String fileName) {
        String safeFolder = folder == null ? "uploads" : folder.replaceAll("[^a-zA-Z0-9_-]", "");
        String safeOwner = ownerId == null ? "anon" : ownerId.replaceAll("[^a-zA-Z0-9_-]", "");
        String baseName = fileName == null ? "upload.jpg" : fileName.replace("\\", "/");
        if (baseName.contains("/")) {
            baseName = baseName.substring(baseName.lastIndexOf('/') + 1);
        }
        String sanitized = baseName.replaceAll("[^a-zA-Z0-9._-]", "_");
        int dot = sanitized.lastIndexOf('.');
        String ext = dot >= 0 ? sanitized.substring(dot + 1).toLowerCase() : "";
        if (!ALLOWED_EXTENSIONS.contains(ext)) {
            throw new IllegalArgumentException("Unsupported upload file type. Allowed: jpg, jpeg, png, webp, pdf.");
        }
        return safeFolder + "/" + safeOwner + "/" + UUID.randomUUID() + "-" + sanitized;
    }

    @Service
    @ConditionalOnProperty(name = "letsagri.storage.provider", havingValue = "stub", matchIfMissing = true)
    class LocalStubStorageUploadService implements StorageUploadService {
        @Override
        public SignedUploadSpec createUploadTarget(String folder, String ownerId, String fileName) {
            String key = buildSafeObjectKey(folder, ownerId, fileName);
            return new SignedUploadSpec(
                key,
                "https://storage.local.letsagri.invalid/" + key,
                "PUT",
                Instant.now().plusSeconds(600).toString(),
                "LOCAL_STUB",
                "PRIVATE_ONLY"
            );
        }
    }

    @Service
    @ConditionalOnProperty(name = "letsagri.storage.provider", havingValue = "gcs")
    class GcsStorageUploadService implements StorageUploadService {
        private final String privateBucket;

        public GcsStorageUploadService(@Value("${letsagri.storage.private-bucket}") String privateBucket) {
            if (privateBucket == null || privateBucket.isBlank()) {
                throw new IllegalStateException("LETSAGRI_GCS_PRIVATE_BUCKET must be configured when letsagri.storage.provider=gcs");
            }
            this.privateBucket = privateBucket.trim();
        }

        @Override
        public SignedUploadSpec createUploadTarget(String folder, String ownerId, String fileName) {
            String key = buildSafeObjectKey(folder, ownerId, fileName);
            return new SignedUploadSpec(
                key,
                "https://storage.googleapis.com/" + privateBucket + "/" + key,
                "PUT",
                Instant.now().plusSeconds(600).toString(),
                "GCS_PRIVATE_BUCKET_READY",
                "PRIVATE_ONLY"
            );
        }
    }
}
