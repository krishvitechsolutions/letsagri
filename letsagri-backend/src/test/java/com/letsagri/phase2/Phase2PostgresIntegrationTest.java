package com.letsagri.phase2;

import com.letsagri.admin.AdminAuditEventRepository;
import com.letsagri.identity.IdentityRepositories;
import com.letsagri.identity.RefreshToken;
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
import java.time.Instant;
import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@Testcontainers
@TestPropertySource(properties = {
    "letsagri.jwt.secret=integration-test-secret-key-at-least-32-bytes-long!!",
    "letsagri.admin.username=admin@test.local",
    "letsagri.admin.password=AdminTestPass123!",
    "letsagri.rate-limit.auth-per-minute=100"
})
class Phase2PostgresIntegrationTest {

    @Container
    @ServiceConnection
    static PostgreSQLContainer<?> postgres = new PostgreSQLContainer<>("postgres:17-alpine");

    @LocalServerPort
    private int port;

    @Autowired
    private JwtTokenService jwtTokenService;

    @Autowired
    private IdentityRepositories.UserRepo userRepo;

    @Autowired
    private IdentityRepositories.VerificationRepo verificationRepo;

    @Autowired
    private IdentityRepositories.RefreshTokenRepo refreshTokenRepo;

    @Autowired
    private AdminAuditEventRepository auditRepo;

    private final HttpClient http = HttpClient.newHttpClient();

    @Test
    void fullPhase2LifecycleWithOwnershipChecksAdminAuditAndTokenRotation() throws Exception {
        // 1. Register Farmer A and Farmer B against real PostgreSQL 17 (Flyway V1-V3 applied)
        var regA = postJson("/api/v1/auth/register", """
            {"fullName":"Farmer A","phoneOrEmail":"farmera@test.local","preferredLocale":"en",
             "accountType":"FARMER","termsAccepted":true,"locationConsent":true,
             "notificationsConsent":true,"aiTrainingOptIn":false}
            """, null);
        assertEquals(201, regA.statusCode(), regA.body());
        String userAId = extractId(regA.body());

        var regB = postJson("/api/v1/auth/register", """
            {"fullName":"Farmer B","phoneOrEmail":"farmerb@test.local","preferredLocale":"hi",
             "accountType":"FARMER","termsAccepted":true,"locationConsent":false,
             "notificationsConsent":false,"aiTrainingOptIn":false}
            """, null);
        assertEquals(201, regB.statusCode(), regB.body());
        String userBId = extractId(regB.body());

        String jwtA = jwtTokenService.issueAccessToken(userAId, List.of("FARMER"), "en");
        String jwtB = jwtTokenService.issueAccessToken(userBId, List.of("FARMER"), "hi");

        // 2. Unauthenticated /auth/me rejected with 401
        assertEquals(401, get("/api/v1/auth/me", null).statusCode());

        // 3. Farmer A creates profile + farm
        var profRes = putJson("/api/v1/farmers/profile",
            """
            {"userId":"%s","state":"Madhya Pradesh","district":"Sehore","profileVisibility":"PRIVATE"}
            """.formatted(userAId), jwtA);
        assertEquals(200, profRes.statusCode(), profRes.body());
        String profileAId = extractId(profRes.body());

        var farmRes = postJson("/api/v1/farms",
            """
            {"farmerProfileId":"%s","farmName":"Green Valley","totalAreaAcres":5.5,"soilType":"Loamy","irrigationType":"Drip"}
            """.formatted(profileAId), jwtA);
        assertEquals(201, farmRes.statusCode(), farmRes.body());
        String farmAId = extractId(farmRes.body());

        // 4. IDOR Check: Farmer B MUST get 403 trying to list/add plots on Farmer A's farm
        assertEquals(403, get("/api/v1/farms/" + farmAId + "/plots", jwtB).statusCode());
        var idorPlot = postJson("/api/v1/farms/" + farmAId + "/plots",
            """
            {"plotName":"Hijack Plot","areaAcres":1.0,"cropName":"Wheat"}
            """, jwtB);
        assertEquals(403, idorPlot.statusCode());

        // 5. Farmer A CAN add plot to their own farm
        var okPlot = postJson("/api/v1/farms/" + farmAId + "/plots",
            """
            {"plotName":"Zone A","areaAcres":2.0,"cropName":"Wheat","growthStage":"Sowing"}
            """, jwtA);
        assertEquals(201, okPlot.statusCode(), okPlot.body());

        // 6. Admin logs in via JWT and approves Farmer A's verification -> badge + audit log persisted
        var adminLogin = postJson("/api/v1/auth/admin/login",
            """
            {"username":"admin@test.local","password":"AdminTestPass123!"}
            """, null);
        assertEquals(200, adminLogin.statusCode(), adminLogin.body());
        String adminJwt = extractField(adminLogin.body(), "accessToken");

        var verRecord = verificationRepo.findByUserIdOrderByCreatedAtDesc(java.util.UUID.fromString(userAId)).get(0);
        var approveRes = patchJson("/api/v1/admin/verifications/" + verRecord.getId() + "/decision",
            """
            {"status":"APPROVED","reason":"Identity verified"}
            """, adminJwt);
        assertEquals(200, approveRes.statusCode(), approveRes.body());

        assertTrue(userRepo.findById(java.util.UUID.fromString(userAId)).orElseThrow().isVerifiedBadge());
        assertFalse(auditRepo.findTop100ByOrderByCreatedAtDesc().isEmpty());

        // 7. Refresh token rotation & replay rejection
        String rawRefresh = jwtTokenService.generateOpaqueRefreshToken();
        refreshTokenRepo.save(new RefreshToken(
            java.util.UUID.fromString(userAId),
            jwtTokenService.hashRefreshToken(rawRefresh),
            Instant.now().plusSeconds(3600)
        ));

        var rotated = postJson("/api/v1/auth/token/refresh",
            "{\"refreshToken\":\"" + rawRefresh + "\"}", null);
        assertEquals(200, rotated.statusCode(), rotated.body());

        var replay = postJson("/api/v1/auth/token/refresh",
            "{\"refreshToken\":\"" + rawRefresh + "\"}", null);
        assertEquals(401, replay.statusCode(), "Replayed revoked refresh token must return 401");
    }

    private HttpResponse<String> get(String path, String bearer) throws Exception {
        var builder = HttpRequest.newBuilder(URI.create("http://localhost:" + port + path)).GET();
        if (bearer != null) builder.header("Authorization", "Bearer " + bearer);
        return http.send(builder.build(), HttpResponse.BodyHandlers.ofString());
    }

    private HttpResponse<String> postJson(String path, String body, String bearer) throws Exception {
        var builder = HttpRequest.newBuilder(URI.create("http://localhost:" + port + path))
            .header("Content-Type", "application/json")
            .POST(HttpRequest.BodyPublishers.ofString(body));
        if (bearer != null) builder.header("Authorization", "Bearer " + bearer);
        return http.send(builder.build(), HttpResponse.BodyHandlers.ofString());
    }

    private HttpResponse<String> putJson(String path, String body, String bearer) throws Exception {
        var builder = HttpRequest.newBuilder(URI.create("http://localhost:" + port + path))
            .header("Content-Type", "application/json")
            .PUT(HttpRequest.BodyPublishers.ofString(body));
        if (bearer != null) builder.header("Authorization", "Bearer " + bearer);
        return http.send(builder.build(), HttpResponse.BodyHandlers.ofString());
    }

    private HttpResponse<String> patchJson(String path, String body, String bearer) throws Exception {
        var builder = HttpRequest.newBuilder(URI.create("http://localhost:" + port + path))
            .header("Content-Type", "application/json")
            .method("PATCH", HttpRequest.BodyPublishers.ofString(body));
        if (bearer != null) builder.header("Authorization", "Bearer " + bearer);
        return http.send(builder.build(), HttpResponse.BodyHandlers.ofString());
    }

    private String extractId(String json) {
        return extractField(json, "id");
    }

    private String extractField(String json, String field) {
        Matcher m = Pattern.compile("\"" + Pattern.quote(field) + "\"\\s*:\\s*\"([^\"]+)\"").matcher(json);
        assertTrue(m.find(), "Expected field '" + field + "' in: " + json);
        return m.group(1);
    }
}
