package com.letsagri.phase7;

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
    "letsagri.jwt.secret=phase7-integration-secret-key-at-least-32-bytes!!",
    "letsagri.admin.username=admin@test.local",
    "letsagri.admin.password=AdminTestPass123!",
    "letsagri.rate-limit.auth-per-minute=100"
})
class Phase7PostgresIntegrationTest {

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
    void verifiedExpertGateEvidenceBackedResponseAndTrainingRegistration() throws Exception {
        var regFarmer = postJson("/api/v1/auth/register", """
            {"fullName":"Farmer Seven","phoneOrEmail":"f7@test.local","preferredLocale":"en",
             "accountType":"FARMER","termsAccepted":true,"locationConsent":true,
             "notificationsConsent":true,"aiTrainingOptIn":false}
            """, null);
        String farmerId = extractField(regFarmer.body(), "id");

        var regExpert = postJson("/api/v1/auth/register", """
            {"fullName":"Dr. Ananya Rao","phoneOrEmail":"exp7@test.local","preferredLocale":"en",
             "accountType":"EXPERT","termsAccepted":true,"locationConsent":false,
             "notificationsConsent":true,"aiTrainingOptIn":false}
            """, null);
        String expertUserId = extractField(regExpert.body(), "id");

        String farmerJwt = jwtTokenService.issueAccessToken(farmerId, List.of("FARMER"), "en");
        String expertJwt = jwtTokenService.issueAccessToken(expertUserId, List.of("EXPERT"), "en");

        // 1. Expert applies -> PENDING (hidden from /public/experts)
        var applyRes = postJson("/api/v1/experts/apply", """
            {"fullName":"Dr. Ananya Rao","qualification":"Ph.D. Agronomy","specialization":"Soil & Wheat",
             "regions":"Madhya Pradesh, Maharashtra","languages":"en,hi","responseSlaHours":24}
            """, expertJwt);
        assertEquals(201, applyRes.statusCode(), applyRes.body());
        String expertProfileId = extractField(applyRes.body(), "id");
        assertFalse(get("/api/v1/public/experts", null).body().contains("Dr. Ananya Rao"));

        // 2. Farmer asks advisory question
        var qRes = postJson("/api/v1/advisory/questions", """
            {"cropName":"Wheat","subject":"Uneven leaf yellowing","questionBody":"Lower leaves turning pale yellow in patches after cold morning.",
             "state":"Madhya Pradesh","district":"Sehore"}
            """, farmerJwt);
        assertEquals(201, qRes.statusCode(), qRes.body());
        String qId = extractField(qRes.body(), "id");

        // 3. UNAPPROVED expert attempting to answer MUST receive 403 Forbidden
        var blocked = postJson("/api/v1/advisory/questions/" + qId + "/respond", """
            {"responseBody":"Check drainage and soil moisture.","evidenceSources":"Draft note","limitationsNote":"Remote review only"}
            """, expertJwt);
        assertEquals(403, blocked.statusCode());

        // 4. Admin approves expert -> visible publicly + audit logged -> expert answers with sources & limitations
        var adminLogin = postJson("/api/v1/auth/admin/login", """
            {"username":"admin@test.local","password":"AdminTestPass123!"}
            """, null);
        String adminJwt = extractField(adminLogin.body(), "accessToken");

        var approve = patchJson("/api/v1/admin/experts/" + expertProfileId + "/status", "{\"status\":\"APPROVED\"}", adminJwt);
        assertEquals(200, approve.statusCode(), approve.body());
        assertTrue(get("/api/v1/public/experts", null).body().contains("Dr. Ananya Rao"));

        var answer = postJson("/api/v1/advisory/questions/" + qId + "/respond", """
            {"responseBody":"Check topsoil drainage and consider a soil test before any nutrient intervention.",
             "evidenceSources":"ICAR Wheat Nutrient Management Bulletin",
             "limitationsNote":"Remote advisory based on description only; confirm locally."}
            """, expertJwt);
        assertEquals(201, answer.statusCode(), answer.body());
        assertTrue(get("/api/v1/advisory/questions", farmerJwt).body().contains("ANSWERED"));
        assertTrue(auditRepo.findTop100ByOrderByCreatedAtDesc().stream()
            .anyMatch(ev -> "EXPERT_STATUS_UPDATED".equals(ev.getAction())));

        // 5. Training session discovery & idempotent registration
        var trainings = get("/api/v1/public/training", null);
        assertEquals(200, trainings.statusCode());
        assertTrue(trainings.body().contains("Soil Moisture Conservation"));

        String sessionId = "70000000-0000-0000-0000-000000000001";
        assertEquals(201, postJson("/api/v1/training/" + sessionId + "/register", "{}", farmerJwt).statusCode());
        assertEquals(200, postJson("/api/v1/training/" + sessionId + "/register", "{}", farmerJwt).statusCode());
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

    private HttpResponse<String> patchJson(String path, String body, String bearer) throws Exception {
        var b = HttpRequest.newBuilder(URI.create("http://localhost:" + port + path))
            .header("Content-Type", "application/json")
            .method("PATCH", HttpRequest.BodyPublishers.ofString(body));
        if (bearer != null) b.header("Authorization", "Bearer " + bearer);
        return http.send(b.build(), HttpResponse.BodyHandlers.ofString());
    }

    private String extractField(String json, String field) {
        Matcher m = Pattern.compile("\"" + Pattern.quote(field) + "\"\\s*:\\s*\"([^\"]+)\"").matcher(json);
        assertTrue(m.find(), "Expected '" + field + "' in: " + json);
        return m.group(1);
    }
}
