package com.letsagri.identity;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface IdentityRepositories {
    interface UserRepo extends JpaRepository<AppUser, UUID> {
        Optional<AppUser> findByPhoneOrEmailIgnoreCase(String phoneOrEmail);
        boolean existsByPhoneOrEmailIgnoreCase(String phoneOrEmail);
    }

    interface OtpRepo extends JpaRepository<OtpChallenge, UUID> {
        Optional<OtpChallenge> findTopByDestinationIgnoreCaseAndPurposeOrderByCreatedAtDesc(
            String destination, OtpChallenge.Purpose purpose
        );
    }

    interface ConsentRepo extends JpaRepository<ConsentRecord, UUID> {
        List<ConsentRecord> findByUserIdOrderByRecordedAtDesc(UUID userId);
    }

    interface VerificationRepo extends JpaRepository<VerificationRecord, UUID> {
        List<VerificationRecord> findByStatusOrderByCreatedAtDesc(VerificationRecord.Status status);
        List<VerificationRecord> findAllByOrderByCreatedAtDesc();
        List<VerificationRecord> findByUserIdOrderByCreatedAtDesc(UUID userId);
    }

    interface RefreshTokenRepo extends JpaRepository<RefreshToken, UUID> {
        Optional<RefreshToken> findByTokenHash(String tokenHash);
        List<RefreshToken> findByUserIdAndRevokedAtIsNull(UUID userId);
    }
}
