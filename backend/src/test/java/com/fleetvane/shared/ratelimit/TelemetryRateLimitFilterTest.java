package com.fleetvane.shared.ratelimit;

import jakarta.servlet.FilterChain;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.mock;

class TelemetryRateLimitFilterTest {

    @Test
    void throttlesTraccarPingAbove60RequestsPerMinutePerIp() throws Exception {
        TelemetryRateLimitFilter filter = new TelemetryRateLimitFilter();
        FilterChain chain = mock(FilterChain.class);

        for (int i = 0; i < 60; i++) {
            MockHttpServletRequest req = new MockHttpServletRequest("GET", "/api/gps/ping");
            req.setRemoteAddr("203.0.113.55");
            MockHttpServletResponse res = new MockHttpServletResponse();
            filter.doFilter(req, res, chain);
            assertEquals(200, res.getStatus());
        }

        MockHttpServletRequest blockedReq = new MockHttpServletRequest("GET", "/api/gps/ping");
        blockedReq.setRemoteAddr("203.0.113.55");
        MockHttpServletResponse blockedRes = new MockHttpServletResponse();
        filter.doFilter(blockedReq, blockedRes, chain);
        assertEquals(429, blockedRes.getStatus());
        assertEquals("60", blockedRes.getHeader("Retry-After"));
    }

    @Test
    void skipsNonTelemetryEndpoints() {
        TelemetryRateLimitFilter filter = new TelemetryRateLimitFilter();
        MockHttpServletRequest req = new MockHttpServletRequest("GET", "/api/shipments");
        assertTrue(filter.shouldNotFilter(req));
    }
}
