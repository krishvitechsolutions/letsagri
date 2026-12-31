package com.letsagri.phase4;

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
    "letsagri.jwt.secret=phase4-integration-secret-key-at-least-32-bytes!!",
    "letsagri.admin.username=admin@test.local",
    "letsagri.admin.password=AdminTestPass123!",
    "letsagri.rate-limit.auth-per-minute=100"
})
class Phase4PostgresIntegrationTest {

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
    void privateCommunityAccessControlPostingReactionsAndModerationTakedown() throws Exception {
        // 1. Register Farmer A (owner) and Farmer B (outsider)
        var regA = postJson("/api/v1/auth/register", """
            {"fullName":"Owner A","phoneOrEmail":"p4a@test.local","preferredLocale":"en",
             "accountType":"FARMER","termsAccepted":true,"locationConsent":true,
             "notificationsConsent":true,"aiTrainingOptIn":false}
            """, null);
        assertEquals(201, regA.statusCode(), regA.body());
        String userA = extractField(regA.body(), "id");

        var regB = postJson("/api/v1/auth/register", """
            {"fullName":"User B","phoneOrEmail":"p4b@test.local","preferredLocale":"en",
             "accountType":"FARMER","termsAccepted":true,"locationConsent":false,
             "notificationsConsent":false,"aiTrainingOptIn":false}
            """, null);
        assertEquals(201, regB.statusCode(), regB.body());
        String userB = extractField(regB.body(), "id");

        String jwtA = jwtTokenService.issueAccessToken(userA, List.of("FARMER"), "en");
        String jwtB = jwtTokenService.issueAccessToken(userB, List.of("FARMER"), "en");

        // 2. Owner creates a PRIVATE community
        var priv = postJson("/api/v1/communities", """
            {"name":"Private Seed Co-op","description":"Private discussion group for verified FPO members.",
             "cropOrTopic":"Cotton","language":"en","region":"Gujarat","visibility":"PRIVATE"}
            """, jwtA);
        assertEquals(201, priv.statusCode(), priv.body());
        String privId = extractField(priv.body(), "id");

        // 3. Public discovery MUST NOT expose the PRIVATE community
        var pubList = get("/api/v1/public/communities", null);
        assertEquals(200, pubList.statusCode());
        assertTrue(pubList.body().contains("Wheat & Rabi Growers Network"));
        assertFalse(pubList.body().contains("Private Seed Co-op"));

        // 4. Non-member Farmer B MUST get 403 reading PRIVATE community posts
        assertEquals(403, get("/api/v1/communities/" + privId + "/posts", jwtB).statusCode());

        // 5. Farmer B requesting to join PRIVATE group gets PENDING (still cannot read posts)
        var joinReq = postJson("/api/v1/communities/" + privId + "/join", "{}", jwtB);
        assertEquals(201, joinReq.statusCode(), joinReq.body());
        assertTrue(joinReq.body().contains("PENDING"));
        assertEquals(403, get("/api/v1/communities/" + privId + "/posts", jwtB).statusCode());

        // 6. Owner posts in PUBLIC community -> comment + reaction -> expertVerified MUST be false
        String publicCommId = "40000000-0000-0000-0000-000000000001";
        assertEquals(201, postJson("/api/v1/communities/" + publicCommId + "/join", "{}", jwtA).statusCode());
        var postRes = postJson("/api/v1/communities/" + publicCommId + "/posts", """
            {"body":"Shared my early sowing observation for wheat in Sehore."}
            """, jwtA);
        assertEquals(201, postRes.statusCode(), postRes.body());
        assertTrue(postRes.body().contains("\"expertVerified\":false"));
        String postId = extractField(postRes.body(), "id");

        var reactRes = postJson("/api/v1/posts/" + postId + "/reactions", "{\"reactionType\":\"HELPFUL\"}", jwtB);
        assertEquals(200, reactRes.statusCode(), reactRes.body());
        assertTrue(reactRes.body().contains("\"totalReactions\":1"));

        // 7. Farmer B reports post -> Admin takes action -> post removed & audit event logged
        var reportRes = postJson("/api/v1/moderation/reports", """
            {"entityType":"POST","entityId":"%s","reason":"UNSAFE_ADVICE","details":"Needs review"}
            """.formatted(postId), jwtB);
        assertEquals(201, reportRes.statusCode(), reportRes.body());
        String reportId = extractField(reportRes.body(), "id");

        var adminLogin = postJson("/api/v1/auth/admin/login", """
            {"username":"admin@test.local","password":"AdminTestPass123!"}
            """, null);
        String adminJwt = extractField(adminLogin.body(), "accessToken");

        var decideRes = patchJson("/api/v1/admin/moderation/reports/" + reportId + "/decision", """
            {"status":"ACTION_TAKEN","note":"Removed pending expert review"}
            """, adminJwt);
        assertEquals(200, decideRes.statusCode(), decideRes.body());

        var remaining = get("/api/v1/communities/" + publicCommId + "/posts", jwtA);
        assertFalse(remaining.body().contains(postId), "Removed post must no longer appear in active feed");
        assertTrue(auditRepo.findTop100ByOrderByCreatedAtDesc().stream()
            .anyMatch(ev -> "MODERATION_DECISION".equals(ev.getAction())));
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
