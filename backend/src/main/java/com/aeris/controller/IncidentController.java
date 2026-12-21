package com.aeris.controller;

import com.aeris.dto.SosRequest;
import com.aeris.dto.StatusUpdateRequest;
import com.aeris.dto.AssignmentRequest;
import com.aeris.model.Incident;
import com.aeris.service.IncidentService;
import com.aeris.security.SosRateLimiter;
import jakarta.validation.Valid;
import java.util.LinkedHashMap;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.RequestMethod;
import org.springframework.web.bind.annotation.*;
import java.time.Instant;
import jakarta.servlet.http.HttpServletRequest;

@RestController
@RequestMapping("/api/incident")
public class IncidentController {
    private final IncidentService incidentService;
    private final SosRateLimiter sosRateLimiter;

    public IncidentController(IncidentService incidentService, SosRateLimiter sosRateLimiter) {
        this.incidentService = incidentService;
        this.sosRateLimiter = sosRateLimiter;
    }

    @PostMapping("/sos")
    public ResponseEntity<Map<String, Object>> createSos(
        @Valid @RequestBody SosRequest request, Authentication authentication,
        HttpServletRequest servletRequest) {
        String rateLimitKey = authentication == null
            ? servletRequest.getRemoteAddr() : authentication.getName();
        if (!sosRateLimiter.allow(rateLimitKey)) {
            return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS)
                .body(Map.of("success", false, "message", "SOS limit reached. Try again in five minutes."));
        }
        Map<String, Object> response = incidentService.createSos(
            request, authentication == null ? null : authentication.getName());
        boolean duplicate = Boolean.TRUE.equals(response.get("duplicate"));
        return ResponseEntity.status(duplicate ? HttpStatus.OK : HttpStatus.CREATED).body(response);
    }

    @GetMapping
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<Map<String, Object>> getIncidents(
        @RequestParam(required = false) String status,
        @RequestParam(required = false) String disasterType,
        @RequestParam(required = false) String q,
        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) Instant from,
        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) Instant to,
        Authentication authentication) {
        String reporterId = authentication.getAuthorities().stream()
            .anyMatch(authority -> authority.getAuthority().equals("ROLE_CITIZEN"))
                ? authentication.getName() : null;
        var incidents = incidentService.searchIncidents(status, disasterType, q, from, to, reporterId);
        Map<String, Object> response = new LinkedHashMap<>();
        response.put("success", true);
        response.put("count", incidents.size());
        response.put("hotspots", incidentService.hotspots(incidents));
        response.put("data", incidents);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/mine")
    @PreAuthorize("hasRole('CITIZEN')")
    public ResponseEntity<Map<String, Object>> myIncidents(Authentication authentication) {
        var incidents = incidentService.getCitizenIncidents(authentication.getName());
        return ResponseEntity.ok(Map.of("success", true, "count", incidents.size(), "data", incidents));
    }

    @GetMapping("/assigned")
    @PreAuthorize("hasAnyRole('AUTHORITY', 'ADMIN')")
    public ResponseEntity<Map<String, Object>> assignedIncidents(Authentication authentication) {
        var incidents = incidentService.getAssignedIncidents(authentication.getName());
        return ResponseEntity.ok(Map.of("success", true, "count", incidents.size(), "data", incidents));
    }

    @GetMapping("/{id}")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<Map<String, Object>> getIncident(
        @PathVariable String id, Authentication authentication) {
        Incident incident = incidentService.getIncident(id);
        boolean elevated = authentication.getAuthorities().stream().anyMatch(authority ->
            authority.getAuthority().equals("ROLE_ADMIN") ||
                authority.getAuthority().equals("ROLE_AUTHORITY"));
        if (!elevated && !isReporter(incident, authentication.getName())) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                .body(Map.of("success", false, "message", "You cannot access this incident"));
        }
        return ResponseEntity.ok(Map.of("success", true, "data", incident));
    }

    @RequestMapping(path = "/{id}/status", method = {RequestMethod.PATCH, RequestMethod.PUT})
    @PreAuthorize("hasAnyRole('AUTHORITY', 'ADMIN')")
    public ResponseEntity<Map<String, Object>> updateStatus(
        @PathVariable String id,
        @Valid @RequestBody StatusUpdateRequest request,
        Authentication authentication
    ) {
        String userId = authentication.getName();
        Incident incident = incidentService.updateStatus(id, request, userId);
        return ResponseEntity.ok(Map.of("success", true, "data", incident));
    }

    @PatchMapping("/{id}/assign")
    @PreAuthorize("hasAnyRole('AUTHORITY', 'ADMIN')")
    public ResponseEntity<Map<String, Object>> assign(
        @PathVariable String id, @Valid @RequestBody AssignmentRequest request,
        Authentication authentication) {
        Incident incident = incidentService.assignIncident(id, request, authentication.getName());
        return ResponseEntity.ok(Map.of("success", true, "data", incident));
    }

    @GetMapping("/{id}/history")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<Map<String, Object>> history(
        @PathVariable String id, Authentication authentication) {
        Incident incident = incidentService.getIncident(id);
        boolean elevated = authentication.getAuthorities().stream().anyMatch(authority ->
            authority.getAuthority().equals("ROLE_ADMIN") ||
                authority.getAuthority().equals("ROLE_AUTHORITY"));
        if (!elevated && !isReporter(incident, authentication.getName())) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                .body(Map.of("success", false, "message", "You cannot access this incident"));
        }
        return ResponseEntity.ok(Map.of("success", true, "data", incidentService.getHistory(id)));
    }

    private boolean isReporter(Incident incident, String userId) {
        return userId.equals(incident.getReporterId())
            || (incident.getReporterIds() != null && incident.getReporterIds().contains(userId));
    }
}
