package com.letsagri.shared;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.Instant;
import java.util.Arrays;
import java.util.Base64;
import java.util.HexFormat;
import java.util.List;
import java.util.Optional;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Dependency-free RFC 7519 HS256 JWT issuer/verifier backed by JDK HmacSHA256
 * and constant-time signature verification.
 * Uses Secret Manager env var LETSAGRI_JWT_SECRET in staging/prod.
 */
@Service
public class JwtTokenService {

    private static final String HEADER_B64 = base64Url("{\"alg\":\"HS256\",\"typ\":\"JWT\"}");
    private static final Pattern STR_CLAIM = Pattern.compile("\"%s\"\\s*:\\s*\"([^\"]*)\"");
    private static final SecureRandom RANDOM = new SecureRandom();

    private final byte[] secretBytes;
    private final String issuer;
    private final long accessTtlSeconds;
    private final long refreshTtlSeconds;

    public record VerifiedToken(String subject, List<String> roles, String locale, long expiresAtEpoch) {}

    public JwtTokenService(
        @Value("${letsagri.jwt.secret}") String secret,
        @Value("${letsagri.jwt.issuer:letsagri}") String issuer,
        @Value("${letsagri.jwt.access-ttl-seconds:900}") long accessTtlSeconds,
        @Value("${letsagri.jwt.refresh-ttl-days:14}") long refreshTtlDays
    ) {
        if (secret == null || secret.getBytes(StandardCharsets.UTF_8).length < 32) {
            throw new IllegalStateException("LETSAGRI_JWT_SECRET must be at least 32 bytes long.");
        }
        this.secretBytes = secret.getBytes(StandardCharsets.UTF_8);
        this.issuer = issuer;
        this.accessTtlSeconds = accessTtlSeconds;
        this.refreshTtlSeconds = refreshTtlDays * 86_400L;
    }

    public String issueAccessToken(String subject, List<String> roles, String locale) {
        long now = Instant.now().getEpochSecond();
        long exp = now + accessTtlSeconds;
        String safeRoles = String.join(",", roles.stream().map(this::sanitize).toList());
        String payload = String.format(
            "{\"iss\":\"%s\",\"sub\":\"%s\",\"roles\":\"%s\",\"loc\":\"%s\",\"iat\":\"%d\",\"exp\":\"%d\"}",
            sanitize(issuer), sanitize(subject), safeRoles, sanitize(locale == null ? "en" : locale), now, exp
        );
        String body = HEADER_B64 + "." + base64Url(payload);
        return body + "." + sign(body);
    }

    public Optional<VerifiedToken> verify(String token) {
        if (token == null || token.isBlank()) return Optional.empty();
        String[] parts = token.split("\\.");
        if (parts.length != 3) return Optional.empty();

        String signingInput = parts[0] + "." + parts[1];
        String expectedSig = sign(signingInput);
        if (!MessageDigest.isEqual(
            expectedSig.getBytes(StandardCharsets.UTF_8),
            parts[2].getBytes(StandardCharsets.UTF_8)
        )) {
            return Optional.empty();
        }

        try {
            String json = new String(Base64.getUrlDecoder().decode(parts[1]), StandardCharsets.UTF_8);
            String iss = extractString(json, "iss").orElse("");
            String sub = extractString(json, "sub").orElse("");
            String rolesRaw = extractString(json, "roles").orElse("");
            String loc = extractString(json, "loc").orElse("en");
            long exp = Long.parseLong(extractString(json, "exp").orElse("0"));

            if (!issuer.equals(iss) || sub.isBlank() || Instant.now().getEpochSecond() >= exp) {
                return Optional.empty();
            }
            List<String> roles = rolesRaw.isBlank()
                ? List.of()
                : Arrays.stream(rolesRaw.split(",")).map(String::trim).filter(s -> !s.isEmpty()).toList();
            return Optional.of(new VerifiedToken(sub, roles, loc, exp));
        } catch (RuntimeException ex) {
            return Optional.empty();
        }
    }

    public String generateOpaqueRefreshToken() {
        byte[] bytes = new byte[32];
        RANDOM.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    public String hashRefreshToken(String rawToken) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] hashed = digest.digest(rawToken.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(hashed);
        } catch (Exception ex) {
            throw new IllegalStateException("SHA-256 unavailable", ex);
        }
    }

    public long getAccessTtlSeconds() { return accessTtlSeconds; }
    public long getRefreshTtlSeconds() { return refreshTtlSeconds; }

    private String sign(String data) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secretBytes, "HmacSHA256"));
            return Base64.getUrlEncoder().withoutPadding()
                .encodeToString(mac.doFinal(data.getBytes(StandardCharsets.UTF_8)));
        } catch (Exception ex) {
            throw new IllegalStateException("Unable to sign JWT", ex);
        }
    }

    private Optional<String> extractString(String json, String key) {
        Matcher m = Pattern.compile(String.format(STR_CLAIM.pattern(), Pattern.quote(key))).matcher(json);
        return m.find() ? Optional.of(m.group(1)) : Optional.empty();
    }

    private String sanitize(String value) {
        return value.replaceAll("[^a-zA-Z0-9@._:\\-+]", "");
    }

    private static String base64Url(String raw) {
        return Base64.getUrlEncoder().withoutPadding().encodeToString(raw.getBytes(StandardCharsets.UTF_8));
    }
}
