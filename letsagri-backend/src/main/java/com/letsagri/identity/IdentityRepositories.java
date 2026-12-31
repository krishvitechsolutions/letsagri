package com.letsagri.identity;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface IdentityRepositories {
    interface UserRepo extends JpaRepository<AppUser, UUID> {
        @Query("SELECT u FROM AppUser u WHERE LOWER(u.phoneOrEmail) = LOWER(:value)")
        Optional<AppUser> findByPhoneOrEmailIgnoreCase(@Param("value") String phoneOrEmail);

        @Query("SELECT COUNT(u) > 0 FROM AppUser u WHERE LOWER(u.phoneOrEmail) = LOWER(:value)")
        boolean existsByPhoneOrEmailIgnoreCase(@Param("value") String phoneOrEmail);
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
