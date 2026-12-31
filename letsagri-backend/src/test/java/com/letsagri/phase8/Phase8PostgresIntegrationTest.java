package com.letsagri.phase8;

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
import java.util.UUID;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@Testcontainers
@TestPropertySource(properties = {
    "letsagri.jwt.secret=phase8-integration-secret-key-at-least-32-bytes!!",
    "letsagri.admin.username=admin@test.local",
    "letsagri.admin.password=AdminTestPass123!",
    "letsagri.rate-limit.auth-per-minute=100"
})
class Phase8PostgresIntegrationTest {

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
    void languagesAppealsAndAdminAnalyticsRbacWorkEndToEnd() throws Exception {
        // 1. Public language catalog seeded by Flyway V9
        var langs = get("/api/v1/public/languages", null);
        assertEquals(200, langs.statusCode(), langs.body());
        assertTrue(langs.body().contains("Marathi"));
        assertTrue(langs.body().contains("Telugu"));

        // 2. Register farmer & confirm farmer gets 403 on admin analytics
        var reg = postJson("/api/v1/auth/register", """
            {"fullName":"Farmer Eight","phoneOrEmail":"f8@test.local","preferredLocale":"hi",
             "accountType":"FARMER","termsAccepted":true,"locationConsent":true,
             "notificationsConsent":true,"aiTrainingOptIn":false}
            """, null);
        String farmerId = extractField(reg.body(), "id");
        String farmerJwt = jwtTokenService.issueAccessToken(farmerId, List.of("FARMER"), "hi");

        var farmerCheck = get("/api/v1/admin/analytics/summary", farmerJwt);
        assertEquals(403, farmerCheck.statusCode(), farmerCheck.body());

        // 3. Farmer submits appeal
        var appeal = postJson("/api/v1/appeals", """
            {"entityType":"LISTING","entityId":"%s","reason":"Listing was paused before I could add quality grade notes."}
            """.formatted(UUID.randomUUID()), farmerJwt);
        assertEquals(201, appeal.statusCode(), appeal.body());
        String appealId = extractField(appeal.body(), "id");

        // 4. Admin logs in, promotes Marathi to LIVE, resolves appeal, reads live analytics KPIs
        var adminLogin = postJson("/api/v1/auth/admin/login", """
            {"username":"admin@test.local","password":"AdminTestPass123!"}
            """, null);
        String adminJwt = extractField(adminLogin.body(), "accessToken");

        var promote = patchJson("/api/v1/admin/languages/mr/status", "{\"status\":\"LIVE\",\"coveragePct\":100}", adminJwt);
        assertEquals(200, promote.statusCode(), promote.body());

        var decide = patchJson("/api/v1/admin/appeals/" + appealId + "/decision",
            "{\"status\":\"OVERTURNED\",\"note\":\"Reinstated after supporting context.\"}", adminJwt);
        assertEquals(200, decide.statusCode(), decide.body());

        var kpis = get("/api/v1/admin/analytics/summary", adminJwt);
        assertEquals(200, kpis.statusCode(), kpis.body());
        assertTrue(kpis.body().contains("\"liveLanguages\":3"));
        assertTrue(kpis.body().contains("\"approvedListings\":3"));
        assertTrue(auditRepo.findTop100ByOrderByCreatedAtDesc().stream()
            .anyMatch(ev -> "LANGUAGE_STATUS_UPDATED".equals(ev.getAction())));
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
