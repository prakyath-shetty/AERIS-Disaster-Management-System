package com.aeris.controller;

import com.aeris.dto.AuthDtos;
import com.aeris.service.AuthService;
import jakarta.validation.Valid;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/register")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Map<String, Object>> register(@Valid @RequestBody AuthDtos.RegisterRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(authService.register(request));
    }

    @PostMapping("/citizen/register")
    public ResponseEntity<Map<String, Object>> registerCitizen(@Valid @RequestBody AuthDtos.RegisterRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(authService.registerCitizen(request));
    }

    @PostMapping("/login")
    public ResponseEntity<Map<String, Object>> login(@Valid @RequestBody AuthDtos.LoginRequest request) {
        return ResponseEntity.ok(authService.login(request));
    }

    @GetMapping("/authorities")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Map<String, Object>> authorities() {
        var authorities = authService.getAuthorities();
        return ResponseEntity.ok(Map.of("success", true, "count", authorities.size(), "data", authorities));
    }

    @GetMapping("/me")
    public ResponseEntity<Map<String, Object>> me(Authentication authentication) {
        return ResponseEntity.ok(Map.of("success", true,
            "user", authService.currentUser(authentication.getName())));
    }

    @PatchMapping("/me/language")
    public ResponseEntity<Map<String, Object>> updateLanguage(
        Authentication authentication, @Valid @RequestBody LanguageRequest request) {
        return ResponseEntity.ok(Map.of("success", true,
            "user", authService.updateLanguage(authentication.getName(), request.language())));
    }

    public record LanguageRequest(@jakarta.validation.constraints.NotBlank String language) {}

    @GetMapping("/users")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Map<String, Object>> users() {
        return ResponseEntity.ok(Map.of("success", true, "data", authService.getAllUsers()));
    }

    @PatchMapping("/users/{id}/availability")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Map<String, Object>> setAvailability(
        @PathVariable String id, @Valid @RequestBody AvailabilityRequest request) {
        return ResponseEntity.ok(Map.of("success", true,
            "data", authService.setAuthorityAvailability(id, request.available())));
    }

    public record AvailabilityRequest(boolean available) {}

    @DeleteMapping("/authorities/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Map<String, Object>> delete(@PathVariable String id) {
        authService.deleteAuthority(id);
        return ResponseEntity.ok(Map.of("success", true, "message", "Authority deleted"));
    }
}
