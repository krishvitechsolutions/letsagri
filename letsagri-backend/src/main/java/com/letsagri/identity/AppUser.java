package com.letsagri.identity;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "users")
public class AppUser {

    public enum AccountStatus { PENDING_VERIFICATION, ACTIVE, SUSPENDED, DELETED }

    @Id
    private UUID id;

    @Column(name = "phone_or_email", nullable = false, unique = true, length = 160)
    private String phoneOrEmail;

    @Column(name = "full_name", nullable = false, length = 120)
    private String fullName;

    @Column(name = "preferred_locale", nullable = false, length = 10)
    private String preferredLocale;

    @Column(name = "password_hash", length = 255)
    private String passwordHash;

    @Enumerated(EnumType.STRING)
    @Column(name = "account_status", nullable = false, length = 24)
    private AccountStatus accountStatus;

    @Column(name = "verified_badge", nullable = false)
    private boolean verifiedBadge;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected AppUser() {}

    public AppUser(String phoneOrEmail, String fullName, String preferredLocale, String passwordHash) {
        this.id = UUID.randomUUID();
        this.phoneOrEmail = phoneOrEmail.trim().toLowerCase();
        this.fullName = fullName.trim();
        this.preferredLocale = "hi".equalsIgnoreCase(preferredLocale) ? "hi" : "en";
        this.passwordHash = passwordHash;
        this.accountStatus = AccountStatus.PENDING_VERIFICATION;
        this.verifiedBadge = false;
        this.createdAt = Instant.now();
        this.updatedAt = Instant.now();
    }

    public UUID getId() { return id; }
    public String getPhoneOrEmail() { return phoneOrEmail; }
    public String getFullName() { return fullName; }
    public void setFullName(String fullName) { this.fullName = fullName; this.updatedAt = Instant.now(); }
    public String getPreferredLocale() { return preferredLocale; }
    public void setPreferredLocale(String preferredLocale) { this.preferredLocale = preferredLocale; this.updatedAt = Instant.now(); }
    public AccountStatus getAccountStatus() { return accountStatus; }
    public void setAccountStatus(AccountStatus accountStatus) { this.accountStatus = accountStatus; this.updatedAt = Instant.now(); }
    public boolean isVerifiedBadge() { return verifiedBadge; }
    public void setVerifiedBadge(boolean verifiedBadge) { this.verifiedBadge = verifiedBadge; this.updatedAt = Instant.now(); }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
}
