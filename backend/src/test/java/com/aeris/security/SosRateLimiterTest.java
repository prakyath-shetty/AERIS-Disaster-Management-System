package com.aeris.security;

import static org.junit.jupiter.api.Assertions.*;

import org.junit.jupiter.api.Test;

class SosRateLimiterTest {
    @Test
    void allowsThreeReportsAndRejectsTheFourthWithinTheWindow() {
        SosRateLimiter limiter = new SosRateLimiter();

        assertTrue(limiter.allow("client-a"));
        assertTrue(limiter.allow("client-a"));
        assertTrue(limiter.allow("client-a"));
        assertFalse(limiter.allow("client-a"));
    }

    @Test
    void tracksClientsIndependently() {
        SosRateLimiter limiter = new SosRateLimiter();

        for (int i = 0; i < 3; i++) assertTrue(limiter.allow("client-a"));
        assertTrue(limiter.allow("client-b"));
    }
}
