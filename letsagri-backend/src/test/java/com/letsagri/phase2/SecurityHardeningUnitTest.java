package com.letsagri.phase2;

import com.letsagri.shared.JwtTokenService;
import com.letsagri.shared.RateLimitFilter;
import jakarta.servlet.FilterChain;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

class SecurityHardeningUnitTest {

    private static final String TEST_SECRET = "unit-test-jwt-secret-key-at-least-32-bytes-long!!";

    @Test
    void jwtSignsVerifiesAndRejectsTampering() {
        var service = new JwtTokenService(TEST_SECRET, "letsagri", 300, 7);
        String token = service.issueAccessToken("00000000-0000-0000-0000-000000000042", List.of("FARMER"), "hi");

        var verified = service.verify(token);
        assertTrue(verified.isPresent());
        assertEquals("00000000-0000-0000-0000-000000000042", verified.get().subject());
        assertEquals(List.of("FARMER"), verified.get().roles());
        assertEquals("hi", verified.get().locale());

        assertTrue(service.verify(token + "tampered").isEmpty());
        assertTrue(service.verify("invalid.jwt").isEmpty());
    }

    @Test
    void jwtRejectsShortSecret() {
        assertThrows(IllegalStateException.class, () -> new JwtTokenService("too-short", "letsagri", 300, 7));
    }

    @Test
    void rateLimiterReturns429AfterWindowLimit() throws Exception {
        var filter = new RateLimitFilter(2, 10);
        FilterChain noop = (req, res) -> {};

        for (int i = 0; i < 2; i++) {
            var req = new MockHttpServletRequest("POST", "/api/v1/auth/otp/request");
            req.setRemoteAddr("10.0.0.99");
            var res = new MockHttpServletResponse();
            filter.doFilter(req, res, noop);
            assertEquals(200, res.getStatus());
        }

        var blockedReq = new MockHttpServletRequest("POST", "/api/v1/auth/otp/request");
        blockedReq.setRemoteAddr("10.0.0.99");
        var blockedRes = new MockHttpServletResponse();
        filter.doFilter(blockedReq, blockedRes, noop);
        assertEquals(429, blockedRes.getStatus());
        assertNotNull(blockedRes.getHeader("Retry-After"));
    }
}
