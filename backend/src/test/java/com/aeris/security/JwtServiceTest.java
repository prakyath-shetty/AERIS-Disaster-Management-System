package com.aeris.security;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import org.junit.jupiter.api.Test;

class JwtServiceTest {
    @Test
    void missingSigningSecretIsRejected() {
        assertThrows(IllegalStateException.class, () -> new JwtService("", 60_000));
    }

    @Test
    void tokenContainsUserAndRoleClaimsAndCanBeParsed() {
        JwtService jwtService = new JwtService(
            "a-long-development-test-secret-with-more-than-32-bytes", 60_000);

        var claims = jwtService.parseToken(jwtService.generateToken("user-id", "AUTHORITY"));

        assertEquals("user-id", claims.getSubject());
        assertEquals("AUTHORITY", claims.get("role"));
    }
}
