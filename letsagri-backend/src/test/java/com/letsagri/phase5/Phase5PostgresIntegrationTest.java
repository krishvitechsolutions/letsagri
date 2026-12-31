package com.letsagri.phase5;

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
    "letsagri.jwt.secret=phase5-integration-secret-key-at-least-32-bytes!!",
    "letsagri.admin.username=admin@test.local",
    "letsagri.admin.password=AdminTestPass123!",
    "letsagri.rate-limit.auth-per-minute=100"
})
class Phase5PostgresIntegrationTest {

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
    void categoryApprovalDirectEnquiriesSellerOwnershipAndAdminRemoval() throws Exception {
        var regSeller = postJson("/api/v1/auth/register", """
            {"fullName":"Seller One","phoneOrEmail":"seller5@test.local","preferredLocale":"en",
             "accountType":"FARMER","termsAccepted":true,"locationConsent":true,
             "notificationsConsent":true,"aiTrainingOptIn":false}
            """, null);
        String sellerId = extractField(regSeller.body(), "id");

        var regBuyer = postJson("/api/v1/auth/register", """
            {"fullName":"Buyer One","phoneOrEmail":"buyer5@test.local","preferredLocale":"en",
             "accountType":"FARMER","termsAccepted":true,"locationConsent":false,
             "notificationsConsent":false,"aiTrainingOptIn":false}
            """, null);
        String buyerId = extractField(regBuyer.body(), "id");

        String sellerJwt = jwtTokenService.issueAccessToken(sellerId, List.of("FARMER"), "en");
        String buyerJwt = jwtTokenService.issueAccessToken(buyerId, List.of("FARMER"), "en");

        // 1. Unapproved seller MUST get 403 publishing in restricted 'seeds' category
        var blockedSeed = postJson("/api/v1/marketplace/listings", """
            {"sellerName":"Unverified Co","categorySlug":"seeds","titleEn":"Unapproved Seed",
             "description":"Testing approval gate.","quantity":10,"unit":"bag",
             "expectedPriceInr":900,"state":"Punjab","district":"Ludhiana"}
            """, sellerJwt);
        assertEquals(403, blockedSeed.statusCode(), blockedSeed.body());

        // 2. Open 'grains' listing starts PENDING_REVIEW and is hidden from public discovery
        var grainRes = postJson("/api/v1/marketplace/listings", """
            {"sellerName":"Seller One Farms","categorySlug":"grains","titleEn":"Desi Bajra Lot",
             "description":"Freshly harvested bajra ready for direct buyer pickup.",
             "quantity":25,"unit":"quintal","expectedPriceInr":2400,"state":"Rajasthan","district":"Jaipur"}
            """, sellerJwt);
        assertEquals(201, grainRes.statusCode(), grainRes.body());
        assertTrue(grainRes.body().contains("PENDING_REVIEW"));
        String listingId = extractField(grainRes.body(), "id");

        var pubBefore = get("/api/v1/public/marketplace/listings?q=Bajra", null);
        assertFalse(pubBefore.body().contains("Desi Bajra Lot"));

        // 3. Admin approves listing -> visible publicly + audit logged
        var adminLogin = postJson("/api/v1/auth/admin/login", """
            {"username":"admin@test.local","password":"AdminTestPass123!"}
            """, null);
        String adminJwt = extractField(adminLogin.body(), "accessToken");

        var approve = patchJson("/api/v1/admin/marketplace/listings/" + listingId + "/status",
            "{\"status\":\"APPROVED\"}", adminJwt);
        assertEquals(200, approve.statusCode(), approve.body());

        var pubAfter = get("/api/v1/public/marketplace/listings?q=Bajra", null);
        assertTrue(pubAfter.body().contains("Desi Bajra Lot"));

        // 4. Buyer submits direct enquiry -> non-seller reply gets 403 -> actual seller replies -> RESPONDED
        var enqRes = postJson("/api/v1/marketplace/enquiries", """
            {"listingId":"%s","buyerName":"Buyer One","buyerContact":"buyer5@test.local",
             "quantityRequested":10,"message":"Can I inspect 10 quintals this week?"}
            """.formatted(listingId), buyerJwt);
        assertEquals(201, enqRes.statusCode(), enqRes.body());
        String enqId = extractField(enqRes.body(), "id");

        var hijackedReply = postJson("/api/v1/marketplace/enquiries/" + enqId + "/reply",
            "{\"responseText\":\"Fake reply\"}", buyerJwt);
        assertEquals(403, hijackedReply.statusCode());

        var okReply = postJson("/api/v1/marketplace/enquiries/" + enqId + "/reply",
            "{\"responseText\":\"Yes, available for inspection Friday morning.\"}", sellerJwt);
        assertEquals(201, okReply.statusCode(), okReply.body());

        // 5. Admin removes listing -> immediately hidden from public discovery & audit recorded
        var remove = patchJson("/api/v1/admin/marketplace/listings/" + listingId + "/status",
            "{\"status\":\"REMOVED\"}", adminJwt);
        assertEquals(200, remove.statusCode());
        assertFalse(get("/api/v1/public/marketplace/listings?q=Bajra", null).body().contains("Desi Bajra Lot"));
        assertTrue(auditRepo.findTop100ByOrderByCreatedAtDesc().stream()
            .anyMatch(ev -> "LISTING_STATUS_UPDATED".equals(ev.getAction())));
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
