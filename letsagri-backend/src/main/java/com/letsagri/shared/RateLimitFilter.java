package com.letsagri.shared;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.time.Instant;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;

/**
 * In-memory fixed-window rate limiter protecting /api/v1/auth/** and /api/v1/public/enquiries
 * on single-instance Cloud Run deployments. Replace with Redis/Memorystore or Cloud Armor
 * when horizontally scaling beyond 1 instance.
 */
@Component
@Order(Ordered.HIGHEST_PRECEDENCE + 1)
public class RateLimitFilter extends OncePerRequestFilter {

    private static final int MAX_BUCKETS = 10_000;
    private static final long WINDOW_SECONDS = 60L;

    private final int authLimit;
    private final int enquiryLimit;
    private final boolean trustForwardedFor;
    private final ConcurrentHashMap<String, WindowCounter> counters = new ConcurrentHashMap<>();

    private record WindowCounter(long windowStartEpoch, AtomicInteger count) {}

    public RateLimitFilter(
        @Value("${letsagri.rate-limit.auth-per-minute:20}") int authLimit,
        @Value("${letsagri.rate-limit.enquiry-per-minute:10}") int enquiryLimit,
        @Value("${letsagri.rate-limit.trust-forwarded-for:false}") boolean trustForwardedFor
    ) {
        this.authLimit = authLimit;
        this.enquiryLimit = enquiryLimit;
        this.trustForwardedFor = trustForwardedFor;
    }

    @Override
    protected void doFilterInternal(
        HttpServletRequest request,
        HttpServletResponse response,
        FilterChain filterChain
    ) throws ServletException, IOException {
        String path = request.getRequestURI();
        int limit = resolveLimit(path, request.getMethod());
        if (limit <= 0) {
            filterChain.doFilter(request, response);
            return;
        }

        if (counters.size() > MAX_BUCKETS) {
            long cutoff = Instant.now().getEpochSecond() - WINDOW_SECONDS;
            counters.entrySet().removeIf(e -> e.getValue().windowStartEpoch() < cutoff);
        }

        String bucket = resolveBucket(path);
        String key = clientIp(request) + ":" + bucket;
        long now = Instant.now().getEpochSecond();

        WindowCounter current = counters.compute(key, (k, existing) -> {
            if (existing == null || now - existing.windowStartEpoch() >= WINDOW_SECONDS) {
                return new WindowCounter(now, new AtomicInteger(1));
            }
            existing.count().incrementAndGet();
            return existing;
        });

        if (current.count().get() > limit) {
            long retryAfter = Math.max(1L, WINDOW_SECONDS - (now - current.windowStartEpoch()));
            response.setStatus(HttpStatus.TOO_MANY_REQUESTS.value());
            response.setHeader("Retry-After", String.valueOf(retryAfter));
            response.setContentType(MediaType.APPLICATION_JSON_VALUE);
            response.getWriter().write(
                "{\"code\":\"RATE_LIMITED\",\"message\":\"Too many requests. Please wait before retrying.\",\"retryAfterSeconds\":" + retryAfter + "}"
            );
            return;
        }

        filterChain.doFilter(request, response);
    }

    private int resolveLimit(String path, String method) {
        if (path.startsWith("/api/v1/auth/") && "POST".equalsIgnoreCase(method)) {
            return authLimit;
        }
        if ("/api/v1/public/enquiries".equals(path) && "POST".equalsIgnoreCase(method)) {
            return enquiryLimit;
        }
        return 0;
    }

    private String resolveBucket(String path) {
        return path.startsWith("/api/v1/auth/") ? "auth" : "enquiry";
    }

    private String clientIp(HttpServletRequest request) {
        // Only read X-Forwarded-For when explicitly behind a trusted reverse proxy (e.g. Cloud Run),
        // and always take the rightmost proxy-appended hop rather than the spoofable leftmost value.
        if (trustForwardedFor) {
            String fwd = request.getHeader("X-Forwarded-For");
            if (fwd != null && !fwd.isBlank()) {
                String[] parts = fwd.split(",");
                for (int i = parts.length - 1; i >= 0; i--) {
                    String candidate = parts[i].trim();
                    if (!candidate.isEmpty()) {
                        return candidate;
                    }
                }
            }
        }
        return request.getRemoteAddr();
    }
}
