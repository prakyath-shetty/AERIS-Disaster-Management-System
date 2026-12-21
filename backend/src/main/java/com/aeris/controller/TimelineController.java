package com.aeris.controller;

import com.aeris.model.Incident;
import com.aeris.service.IncidentService;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/timeline")
public class TimelineController {
    private final IncidentService incidentService;

    public TimelineController(IncidentService incidentService) {
        this.incidentService = incidentService;
    }

    @GetMapping("/{incidentId}")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<Map<String, Object>> timeline(
        @PathVariable String incidentId, Authentication authentication) {
        Incident incident = incidentService.getIncident(incidentId);
        boolean elevated = authentication.getAuthorities().stream().anyMatch(authority ->
            authority.getAuthority().equals("ROLE_ADMIN")
                || authority.getAuthority().equals("ROLE_AUTHORITY"));
        boolean reporter = authentication.getName().equals(incident.getReporterId())
            || (incident.getReporterIds() != null
                && incident.getReporterIds().contains(authentication.getName()));
        if (!elevated && !reporter) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You cannot access this incident");
        }
        return ResponseEntity.ok(Map.of("success", true,
            "data", incidentService.getTimeline(incidentId)));
    }
}
