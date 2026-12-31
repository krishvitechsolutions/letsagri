package com.letsagri.identity;

import com.letsagri.shared.JwtTokenService;
import com.letsagri.shared.ResourceNotFoundException;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1")
public class IdentityController {

    private static final Duration OTP_TTL = Duration.ofMinutes(10);
    private final SecureRandom random = new SecureRandom();

    private final IdentityRepositories.UserRepo userRepo;
    private final IdentityRepositories.OtpRepo otpRepo;
    private final IdentityRepositories.ConsentRepo consentRepo;
    private final IdentityRepositories.VerificationRepo verificationRepo;
    private final IdentityRepositories.RefreshTokenRepo refreshTokenRepo;
    private final OtpDeliveryAdapter otpDeliveryAdapter;
    private final PasswordEncoder passwordEncoder;
    private final JwtTokenService jwtTokenService;
    private final UserDetailsService userDetailsService;

    public IdentityController(
        IdentityRepositories.UserRepo userRepo,
        IdentityRepositories.OtpRepo otpRepo,
        IdentityRepositories.ConsentRepo consentRepo,
        IdentityRepositories.VerificationRepo verificationRepo,
        IdentityRepositories.RefreshTokenRepo refreshTokenRepo,
        OtpDeliveryAdapter otpDeliveryAdapter,
        PasswordEncoder passwordEncoder,
        JwtTokenService jwtTokenService,
        UserDetailsService userDetailsService
    ) {
        this.userRepo = userRepo;
        this.otpRepo = otpRepo;
        this.consentRepo = consentRepo;
        this.verificationRepo = verificationRepo;
        this.refreshTokenRepo = refreshTokenRepo;
        this.otpDeliveryAdapter = otpDeliveryAdapter;
        this.passwordEncoder = passwordEncoder;
        this.jwtTokenService = jwtTokenService;
        this.userDetailsService = userDetailsService;
    }

    public record RegisterRequest(
        @NotBlank @Size(min = 2, max = 120) String fullName,
        @NotBlank @Size(min = 5, max = 160) String phoneOrEmail,
        @NotBlank String preferredLocale,
        @NotNull VerificationRecord.EntityType accountType,
        boolean termsAccepted,
        boolean locationConsent,
        boolean notificationsConsent,
        boolean aiTrainingOptIn,
        String sourceChannel
    ) {}

    public record OtpRequest(
        @NotBlank @Size(min = 5, max = 160) String destination,
        @NotNull OtpChallenge.Purpose purpose
    ) {}

    public record OtpVerifyRequest(
        @NotBlank @Size(min = 5, max = 160) String destination,
        @NotNull OtpChallenge.Purpose purpose,
        @NotBlank @Size(min = 4, max = 8) String code
    ) {}

    public record RefreshRequest(@NotBlank String refreshToken) {}

    public record AdminLoginRequest(@NotBlank String username, @NotBlank String password) {}

    public record TokenResponse(
        boolean verified,
        String accessToken,
        String refreshToken,
        long expiresInSeconds,
        String tokenType,
        UUID userId,
        List<String> roles
    ) {}

    public record ConsentRequest(
        @NotNull UUID userId,
        @NotNull ConsentRecord.ConsentType consentType,
        boolean granted,
        String policyVersion,
        String sourceChannel
    ) {}

    @PostMapping("/auth/register")
    @Transactional
    public ResponseEntity<AppUser> register(@Valid @RequestBody RegisterRequest req) {
        if (!req.termsAccepted()) {
            throw new IllegalArgumentException("Terms and privacy notice must be accepted to register.");
        }
        if (userRepo.existsByPhoneOrEmailIgnoreCase(req.phoneOrEmail())) {
            throw new IllegalArgumentException("An account with this phone or email already exists.");
        }

        var user = userRepo.save(new AppUser(req.phoneOrEmail(), req.fullName(), req.preferredLocale(), null));
        String channel = req.sourceChannel() == null ? "WEB" : req.sourceChannel();

        consentRepo.saveAll(List.of(
            new ConsentRecord(user.getId(), ConsentRecord.ConsentType.TERMS_AND_PRIVACY, true, "v3.0", channel),
            new ConsentRecord(user.getId(), ConsentRecord.ConsentType.LOCATION, req.locationConsent(), "v3.0", channel),
            new ConsentRecord(user.getId(), ConsentRecord.ConsentType.NOTIFICATIONS, req.notificationsConsent(), "v3.0", channel),
            new ConsentRecord(user.getId(), ConsentRecord.ConsentType.AI_TRAINING_OPT_IN, req.aiTrainingOptIn(), "v3.0", channel)
        ));

        verificationRepo.save(new VerificationRecord(user.getId(), req.accountType()));
        issueOtp(user.getPhoneOrEmail(), OtpChallenge.Purpose.REGISTER);

        return ResponseEntity.status(HttpStatus.CREATED).body(user);
    }

    @PostMapping("/auth/otp/request")
    @Transactional
    public ResponseEntity<Void> requestOtp(@Valid @RequestBody OtpRequest req) {
        issueOtp(req.destination(), req.purpose());
        return ResponseEntity.accepted().build();
    }

    @PostMapping("/auth/otp/verify")
    @Transactional
    public ResponseEntity<TokenResponse> verifyOtp(@Valid @RequestBody OtpVerifyRequest req) {
        var now = Instant.now();
        var challenge = otpRepo.findTopByDestinationIgnoreCaseAndPurposeOrderByCreatedAtDesc(
            req.destination(), req.purpose()
        ).orElseThrow(() -> new ResourceNotFoundException("No OTP challenge found."));

        if (!challenge.isUsable(now)) {
            throw new IllegalArgumentException("OTP challenge expired or exceeded max attempts.");
        }
        if (!passwordEncoder.matches(req.code().trim(), challenge.getCodeHash())) {
            challenge.recordFailedAttempt();
            otpRepo.save(challenge);
            throw new SecurityException("Invalid verification code.");
        }

        challenge.markConsumed(now);
        otpRepo.save(challenge);

        var user = userRepo.findByPhoneOrEmailIgnoreCase(req.destination())
            .orElseThrow(() -> new ResourceNotFoundException("Account not found."));
        if (user.getAccountStatus() == AppUser.AccountStatus.PENDING_VERIFICATION) {
            user.setAccountStatus(AppUser.AccountStatus.ACTIVE);
            userRepo.save(user);
        }

        return ResponseEntity.ok(mintTokenPair(user, resolveUserRoles(user.getId())));
    }

    @PostMapping("/auth/token/refresh")
    @Transactional
    public ResponseEntity<TokenResponse> refresh(@Valid @RequestBody RefreshRequest req) {
        var now = Instant.now();
        String hash = jwtTokenService.hashRefreshToken(req.refreshToken().trim());
        var stored = refreshTokenRepo.findByTokenHash(hash)
            .orElseThrow(() -> new SecurityException("Invalid refresh token."));

        if (!stored.isActive(now)) {
            throw new SecurityException("Refresh token has expired or been revoked.");
        }

        var user = userRepo.findById(stored.getUserId())
            .orElseThrow(() -> new SecurityException("User account no longer available."));

        String newRaw = jwtTokenService.generateOpaqueRefreshToken();
        var replacement = refreshTokenRepo.save(new RefreshToken(
            user.getId(),
            jwtTokenService.hashRefreshToken(newRaw),
            now.plusSeconds(jwtTokenService.getRefreshTtlSeconds())
        ));
        stored.revoke(now, replacement.getId());
        refreshTokenRepo.save(stored);

        List<String> roles = resolveUserRoles(user.getId());
        String access = jwtTokenService.issueAccessToken(user.getId().toString(), roles, user.getPreferredLocale());
        return ResponseEntity.ok(new TokenResponse(
            true, access, newRaw, jwtTokenService.getAccessTtlSeconds(), "Bearer", user.getId(), roles
        ));
    }

    @PostMapping("/auth/logout")
    @Transactional
    public ResponseEntity<Void> logout(Authentication auth) {
        if (auth == null) throw new SecurityException("Authentication required.");
        try {
            UUID userId = UUID.fromString(auth.getName());
            var now = Instant.now();
            var active = refreshTokenRepo.findByUserIdAndRevokedAtIsNull(userId);
            active.forEach(t -> t.revoke(now, null));
            refreshTokenRepo.saveAll(active);
        } catch (IllegalArgumentException ignored) {
            // Admin principal (non-UUID) holds no DB refresh tokens.
        }
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/auth/admin/login")
    public ResponseEntity<Map<String, Object>> adminLogin(@Valid @RequestBody AdminLoginRequest req) {
        var user = userDetailsService.loadUserByUsername(req.username().trim());
        if (!passwordEncoder.matches(req.password(), user.getPassword())) {
            throw new SecurityException("Invalid admin credentials.");
        }
        List<String> roles = user.getAuthorities().stream()
            .map(a -> a.getAuthority().replaceFirst("^ROLE_", ""))
            .toList();
        String access = jwtTokenService.issueAccessToken(user.getUsername(), roles, "en");
        return ResponseEntity.ok(Map.of(
            "accessToken", access,
            "tokenType", "Bearer",
            "expiresInSeconds", jwtTokenService.getAccessTtlSeconds(),
            "roles", roles
        ));
    }

    @GetMapping("/auth/me")
    public ResponseEntity<?> me(Authentication auth) {
        if (auth == null) throw new SecurityException("Authentication required.");
        var roles = auth.getAuthorities().stream().map(a -> a.getAuthority()).toList();
        try {
            UUID userId = UUID.fromString(auth.getName());
            var user = userRepo.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found."));
            return ResponseEntity.ok(Map.of(
                "userId", user.getId(),
                "fullName", user.getFullName(),
                "locale", user.getPreferredLocale(),
                "accountStatus", user.getAccountStatus(),
                "verifiedBadge", user.isVerifiedBadge(),
                "roles", roles
            ));
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.ok(Map.of("subject", auth.getName(), "roles", roles));
        }
    }

    @PostMapping("/consents")
    @Transactional
    public ResponseEntity<ConsentRecord> recordConsent(@Valid @RequestBody ConsentRequest req, Authentication auth) {
        if (!isAdmin(auth) && !req.userId().toString().equals(auth.getName())) {
            throw new AccessDeniedException("Cannot record consent for another user.");
        }
        if (!userRepo.existsById(req.userId())) {
            throw new ResourceNotFoundException("User not found");
        }
        var saved = consentRepo.save(new ConsentRecord(
            req.userId(), req.consentType(), req.granted(), req.policyVersion(), req.sourceChannel()
        ));
        return ResponseEntity.status(HttpStatus.CREATED).body(saved);
    }

    private TokenResponse mintTokenPair(AppUser user, List<String> roles) {
        var now = Instant.now();
        String rawRefresh = jwtTokenService.generateOpaqueRefreshToken();
        refreshTokenRepo.save(new RefreshToken(
            user.getId(),
            jwtTokenService.hashRefreshToken(rawRefresh),
            now.plusSeconds(jwtTokenService.getRefreshTtlSeconds())
        ));
        String access = jwtTokenService.issueAccessToken(user.getId().toString(), roles, user.getPreferredLocale());
        return new TokenResponse(
            true, access, rawRefresh, jwtTokenService.getAccessTtlSeconds(), "Bearer", user.getId(), roles
        );
    }

    private List<String> resolveUserRoles(UUID userId) {
        var latest = verificationRepo.findByUserIdOrderByCreatedAtDesc(userId);
        if (!latest.isEmpty()) {
            return List.of(latest.get(0).getEntityType().name());
        }
        return List.of("FARMER");
    }

    private boolean isAdmin(Authentication auth) {
        return auth != null && auth.getAuthorities().stream()
            .anyMatch(a -> "ROLE_ADMIN".equals(a.getAuthority()));
    }

    private void issueOtp(String destination, OtpChallenge.Purpose purpose) {
        String code = String.format("%06d", random.nextInt(1_000_000));
        otpRepo.save(new OtpChallenge(destination, passwordEncoder.encode(code), purpose, Instant.now().plus(OTP_TTL)));
        otpDeliveryAdapter.sendOtp(destination, purpose.name(), code);
    }
}
