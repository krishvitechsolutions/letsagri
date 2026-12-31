package com.letsagri.phase3;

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
    "letsagri.jwt.secret=phase3-integration-secret-key-at-least-32-bytes!!",
    "letsagri.admin.username=admin@test.local",
    "letsagri.admin.password=AdminTestPass123!",
    "letsagri.rate-limit.auth-per-minute=100"
})
class Phase3PostgresIntegrationTest {

    @Container
    @ServiceConnection
    static PostgreSQLContainer<?> postgres = new PostgreSQLContainer<>("postgres:17-alpine");

    @LocalServerPort
    private int port;

    @Autowired
    private JwtTokenService jwtTokenService;

    private final HttpClient http = HttpClient.newHttpClient();

    @Test
    void calendarTemplatesRemindersWeatherAndDashboardAggregateCleanly() throws Exception {
        // 1. Public EN/HI crop calendar templates seeded by Flyway V4
        var templates = get("/api/v1/public/crop-calendar/templates", null);
        assertEquals(200, templates.statusCode(), templates.body());
        assertTrue(templates.body().contains("Wheat"));
        assertTrue(templates.body().contains("Tomato"));

        // 2. Register two farmers
        var regA = postJson("/api/v1/auth/register", """
            {"fullName":"Phase3 Farmer A","phoneOrEmail":"p3a@test.local","preferredLocale":"en",
             "accountType":"FARMER","termsAccepted":true,"locationConsent":true,
             "notificationsConsent":true,"aiTrainingOptIn":false}
            """, null);
        assertEquals(201, regA.statusCode(), regA.body());
        String userAId = extractField(regA.body(), "id");

        var regB = postJson("/api/v1/auth/register", """
            {"fullName":"Phase3 Farmer B","phoneOrEmail":"p3b@test.local","preferredLocale":"hi",
             "accountType":"FARMER","termsAccepted":true,"locationConsent":false,
             "notificationsConsent":false,"aiTrainingOptIn":false}
            """, null);
        assertEquals(201, regB.statusCode(), regB.body());
        String userBId = extractField(regB.body(), "id");

        String jwtA = jwtTokenService.issueAccessToken(userAId, List.of("FARMER"), "en");
        String jwtB = jwtTokenService.issueAccessToken(userBId, List.of("FARMER"), "hi");

        // 3. Farmer A creates a reminder
        var remRes = postJson("/api/v1/reminders", """
            {"title":"Inspect topsoil moisture","notes":"Check 5-7cm depth","dueDate":"2027-01-10","sourceType":"CALENDAR_TEMPLATE"}
            """, jwtA);
        assertEquals(201, remRes.statusCode(), remRes.body());
        String reminderId = extractField(remRes.body(), "id");

        // 4. IDOR Check: Farmer B cannot complete Farmer A's reminder (must return 403)
        var hijack = patchJson("/api/v1/reminders/" + reminderId, """
            {"status":"COMPLETED"}
            """, jwtB);
        assertEquals(403, hijack.statusCode());

        // 5. Farmer A marks reminder COMPLETED
        var complete = patchJson("/api/v1/reminders/" + reminderId, """
            {"status":"COMPLETED"}
            """, jwtA);
        assertEquals(200, complete.statusCode(), complete.body());
        assertTrue(complete.body().contains("COMPLETED"));

        // 6. Weather summary exposes provider, dataKind, and non-guarantee disclaimer
        var weather = get("/api/v1/weather/summary?state=Maharashtra&district=Nashik", jwtA);
        assertEquals(200, weather.statusCode(), weather.body());
        assertTrue(weather.body().contains("INDICATIVE_SAMPLE"));
        assertTrue(weather.body().contains("not a guaranteed outcome"));

        // 7. Notification preferences update works for Farmer A
        var prefs = putJson("/api/v1/notifications/preferences", """
            {"cropReminders":true,"weatherAlerts":true,"marketplaceUpdates":false,"communityUpdates":true}
            """, jwtA);
        assertEquals(200, prefs.statusCode(), prefs.body());

        // 8. Dashboard aggregates user, reminders, weather, and preferences
        var dash = get("/api/v1/dashboard", jwtA);
        assertEquals(200, dash.statusCode(), dash.body());
        assertTrue(dash.body().contains("Inspect topsoil moisture"));
        assertTrue(dash.body().contains("INDICATIVE_SAMPLE"));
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

    private HttpResponse<String> putJson(String path, String body, String bearer) throws Exception {
        var b = HttpRequest.newBuilder(URI.create("http://localhost:" + port + path))
            .header("Content-Type", "application/json")
            .PUT(HttpRequest.BodyPublishers.ofString(body));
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
