package com.letsagri.identity;

import com.letsagri.shared.ResourceNotFoundException;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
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
    private final OtpDeliveryAdapter otpDeliveryAdapter;
    private final PasswordEncoder passwordEncoder;

    public IdentityController(
        IdentityRepositories.UserRepo userRepo,
        IdentityRepositories.OtpRepo otpRepo,
        IdentityRepositories.ConsentRepo consentRepo,
        IdentityRepositories.VerificationRepo verificationRepo,
        OtpDeliveryAdapter otpDeliveryAdapter,
        PasswordEncoder passwordEncoder
    ) {
        this.userRepo = userRepo;
        this.otpRepo = otpRepo;
        this.consentRepo = consentRepo;
        this.verificationRepo = verificationRepo;
        this.otpDeliveryAdapter = otpDeliveryAdapter;
        this.passwordEncoder = passwordEncoder;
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
    public ResponseEntity<?> verifyOtp(@Valid @RequestBody OtpVerifyRequest req) {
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
            throw new IllegalArgumentException("Invalid verification code.");
        }

        challenge.markConsumed(now);
        otpRepo.save(challenge);

        var userOpt = userRepo.findByPhoneOrEmailIgnoreCase(req.destination());
        userOpt.ifPresent(user -> {
            if (user.getAccountStatus() == AppUser.AccountStatus.PENDING_VERIFICATION) {
                user.setAccountStatus(AppUser.AccountStatus.ACTIVE);
                userRepo.save(user);
            }
        });
        return ResponseEntity.ok().body(java.util.Map.of("verified", true, "destination", req.destination()));
    }

    @PostMapping("/consents")
    @Transactional
    public ResponseEntity<ConsentRecord> recordConsent(@Valid @RequestBody ConsentRequest req) {
        if (!userRepo.existsById(req.userId())) {
            throw new ResourceNotFoundException("User not found");
        }
        var saved = consentRepo.save(new ConsentRecord(
            req.userId(), req.consentType(), req.granted(), req.policyVersion(), req.sourceChannel()
        ));
        return ResponseEntity.status(HttpStatus.CREATED).body(saved);
    }

    private void issueOtp(String destination, OtpChallenge.Purpose purpose) {
        String code = String.format("%06d", random.nextInt(1_000_000));
        otpRepo.save(new OtpChallenge(destination, passwordEncoder.encode(code), purpose, Instant.now().plus(OTP_TTL)));
        otpDeliveryAdapter.sendOtp(destination, purpose.name(), code);
    }
}
