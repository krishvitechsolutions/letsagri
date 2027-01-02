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
        var filter = new RateLimitFilter(2, 10, false);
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

    @Test
    void rateLimiterIgnoresSpoofedLeftmostXForwardedFor() throws Exception {
        var strictFilter = new RateLimitFilter(1, 10, false);
        var proxyFilter = new RateLimitFilter(1, 10, true);
        FilterChain noop = (req, res) -> {};

        var r1 = new MockHttpServletRequest("POST", "/api/v1/auth/otp/request");
        r1.setRemoteAddr("10.0.0.5");
        r1.addHeader("X-Forwarded-For", "1.1.1.1");
        var res1 = new MockHttpServletResponse();
        strictFilter.doFilter(r1, res1, noop);
        assertEquals(200, res1.getStatus());

        var r2 = new MockHttpServletRequest("POST", "/api/v1/auth/otp/request");
        r2.setRemoteAddr("10.0.0.5");
        r2.addHeader("X-Forwarded-For", "2.2.2.2");
        var res2 = new MockHttpServletResponse();
        strictFilter.doFilter(r2, res2, noop);
        assertEquals(429, res2.getStatus());

        var p1 = new MockHttpServletRequest("POST", "/api/v1/auth/otp/request");
        p1.addHeader("X-Forwarded-For", "9.9.9.9, 203.0.113.10");
        var pres1 = new MockHttpServletResponse();
        proxyFilter.doFilter(p1, pres1, noop);
        assertEquals(200, pres1.getStatus());

        var p2 = new MockHttpServletRequest("POST", "/api/v1/auth/otp/request");
        p2.addHeader("X-Forwarded-For", "8.8.8.8, 203.0.113.10");
        var pres2 = new MockHttpServletResponse();
        proxyFilter.doFilter(p2, pres2, noop);
        assertEquals(429, pres2.getStatus());
    }
}
