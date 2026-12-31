package com.letsagri.phase6;

import com.letsagri.admin.AdminAuditEventRepository;
import com.letsagri.shared.JwtTokenService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.test.context.TestPropertySource;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@Testcontainers
@TestPropertySource(properties = {
    "letsagri.jwt.secret=phase6-integration-secret-key-at-least-32-bytes!!",
    "letsagri.admin.username=admin@test.local",
    "letsagri.admin.password=AdminTestPass123!",
    "letsagri.rate-limit.auth-per-minute=100"
})
class Phase6PostgresIntegrationTest {

    @Container
    @ServiceConnection
    static PostgreSQLContainer<?> postgres = new PostgreSQLContainer<>("postgres:17-alpine");

    @LocalServerPort
    private int port;

    @Autowired
    private JwtTokenService jwtTokenService;

    @Autowired
    private AdminAuditEventRepository auditRepo;

    private final HttpClient http = HttpClient.newHttpClient();

    @Test
    void safetyPolicyGatesUnsupportedPoorQualityLowConfidenceIdorAndExpertOverride() throws Exception {
        var regA = postJson("/api/v1/auth/register", """
            {"fullName":"Scan Farmer A","phoneOrEmail":"scan6a@test.local","preferredLocale":"en",
             "accountType":"FARMER","termsAccepted":true,"locationConsent":true,
             "notificationsConsent":true,"aiTrainingOptIn":false}
            """, null);
        String userA = extractField(regA.body(), "id");

        var regB = postJson("/api/v1/auth/register", """
            {"fullName":"Scan Farmer B","phoneOrEmail":"scan6b@test.local","preferredLocale":"en",
             "accountType":"FARMER","termsAccepted":true,"locationConsent":false,
             "notificationsConsent":false,"aiTrainingOptIn":false}
            """, null);
        String userB = extractField(regB.body(), "id");

        String jwtA = jwtTokenService.issueAccessToken(userA, List.of("FARMER"), "en");
        String jwtB = jwtTokenService.issueAccessToken(userB, List.of("FARMER"), "en");

        // 1. Unsupported crop -> UNSUPPORTED_CROP & allowDosageGuidance=false
        var unsup = postJson("/api/v1/crop-scans", """
            {"cropName":"Sugarcane","symptomsNote":"Yellow spots","trainingConsentGranted":false}
            """, jwtA);
        assertEquals(201, unsup.statusCode(), unsup.body());
        String unsupId = extractScanCaseId(unsup.body());

        var unsupResult = postJson("/api/v1/crop-scans/" + unsupId + "/complete", """
            {"imageQualityOk":true,"simulatedConfidencePct":95,"simulatedLabel":"Rust","highRisk":false}
            """, jwtA);
        assertEquals(200, unsupResult.statusCode(), unsupResult.body());
        assertTrue(unsupResult.body().contains("UNSUPPORTED_CROP"));
        assertTrue(unsupResult.body().contains("\"allowDosageGuidance\":false"));

        // 2. Poor photo quality -> REQUEST_BETTER_PHOTO
        var poor = postJson("/api/v1/crop-scans", """
            {"cropName":"Wheat","symptomsNote":"Blurry photo","trainingConsentGranted":false}
            """, jwtA);
        String poorId = extractScanCaseId(poor.body());
        var poorResult = postJson("/api/v1/crop-scans/" + poorId + "/complete", """
            {"imageQualityOk":false,"simulatedConfidencePct":90,"simulatedLabel":"Leaf Rust","highRisk":false}
            """, jwtA);
        assertTrue(poorResult.body().contains("REQUEST_BETTER_PHOTO"));

        // 3. Pilot crop low confidence -> ESCALATE_TO_EXPERT & IDOR check (Farmer B gets 403)
        var tom = postJson("/api/v1/crop-scans", """
            {"cropName":"Tomato","symptomsNote":"Dark brown rings on lower leaves","trainingConsentGranted":false}
            """, jwtA);
        String tomId = extractScanCaseId(tom.body());
        var tomResult = postJson("/api/v1/crop-scans/" + tomId + "/complete", """
            {"imageQualityOk":true,"simulatedConfidencePct":61,"simulatedLabel":"Possible Early Blight Visual","highRisk":false}
            """, jwtA);
        assertTrue(tomResult.body().contains("ESCALATE_TO_EXPERT"));
        assertTrue(tomResult.body().contains("\"allowDosageGuidance\":false"));

        assertEquals(403, get("/api/v1/crop-scans/" + tomId, jwtB).statusCode());

        // 4. Expert review override preserves original AI issue separately + audit log
        var adminLogin = postJson("/api/v1/auth/admin/login", """
            {"username":"admin@test.local","password":"AdminTestPass123!"}
            """, null);
        String adminJwt = extractField(adminLogin.body(), "accessToken");

        var review = postJson("/api/v1/admin/crop-scans/" + tomId + "/review", """
            {"expertAssessment":"Likely environmental leaf scorch rather than fungal blight; verify watering schedule.",
             "overrideApplied":true,"sources":"ICAR Horticulture Diagnostic Guide"}
            """, adminJwt);
        assertEquals(200, review.statusCode(), review.body());
        assertTrue(review.body().contains("Possible Early Blight Visual"));
        assertTrue(review.body().contains("\"overrideApplied\":true"));

        var detail = get("/api/v1/crop-scans/" + tomId, jwtA);
        assertTrue(detail.body().contains("EXPERT_REVIEWED"));
        assertTrue(detail.body().contains("Possible Early Blight Visual"));
        assertTrue(auditRepo.findTop100ByOrderByCreatedAtDesc().stream()
            .anyMatch(ev -> "EXPERT_SCAN_REVIEW".equals(ev.getAction())));
    }

    private HttpResponse<String> get(String path, String bearer) throws Exception {
        var b = HttpRequest.newBuilder(URI.create("http://localhost:" + port + path)).GET();
        if (bearer != null) b.header("Authorization", "Bearer " + bearer);
        return http.send(b.build(), HttpResponse.BodyHandlers.ofString());
    }

    private HttpResponse<String> postJson(String path, String body, String bearer) throws Exception {
        var b = HttpRequest.newBuilder(URI.create("http://localhost:" + port + path))
            .header("Content-Type", "application/json")
            .POST(HttpRequest.BodyPublishers.ofString(body));
        if (bearer != null) b.header("Authorization", "Bearer " + bearer);
        return http.send(b.build(), HttpResponse.BodyHandlers.ofString());
    }

    private String extractScanCaseId(String json) {
        int idx = json.indexOf("\"scanCase\"");
        return extractField(json.substring(Math.max(idx, 0)), "id");
    }

    private String extractField(String json, String field) {
        Matcher m = Pattern.compile("\"" + Pattern.quote(field) + "\"\\s*:\\s*\"([^\"]+)\"").matcher(json);
        assertTrue(m.find(), "Expected '" + field + "' in: " + json);
        return m.group(1);
    }
}
