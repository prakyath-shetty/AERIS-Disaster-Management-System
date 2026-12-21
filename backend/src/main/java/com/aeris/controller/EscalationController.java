package com.aeris.controller;

import com.aeris.model.EscalationRule;
import com.aeris.model.Incident;
import com.aeris.repository.EscalationRuleRepository;
import com.aeris.repository.IncidentRepository;
import java.time.Duration;
import java.time.Instant;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping({"/api/escalation", "/api/Escalation"})
public class EscalationController {
    private final IncidentRepository incidentRepository;
    private final EscalationRuleRepository ruleRepository;

    public EscalationController(IncidentRepository incidentRepository,
                                EscalationRuleRepository ruleRepository) {
        this.incidentRepository = incidentRepository;
        this.ruleRepository = ruleRepository;
    }

    @GetMapping("/check/{incidentId}")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<Map<String, Object>> check(
        @PathVariable String incidentId, Authentication authentication) {
        Incident incident = incidentRepository.findById(incidentId)
            .orElseThrow(() -> new org.springframework.web.server.ResponseStatusException(
                HttpStatus.NOT_FOUND, "Incident not found"));
        boolean elevated = authentication.getAuthorities().stream().anyMatch(authority ->
            authority.getAuthority().equals("ROLE_ADMIN")
                || authority.getAuthority().equals("ROLE_AUTHORITY"));
        boolean reporter = authentication.getName().equals(incident.getReporterId())
            || (incident.getReporterIds() != null
                && incident.getReporterIds().contains(authentication.getName()));
        if (!elevated && !reporter) {
            throw new org.springframework.web.server.ResponseStatusException(
                HttpStatus.FORBIDDEN, "You cannot access this incident");
        }
        var rules = ruleRepository.findByDisasterTypeAndSeverityAndActiveOrderByEscalationAfterMinutesAsc(
            incident.getDisasterType(), incident.getSeverity(), true);
        if (rules.isEmpty()) {
            return ResponseEntity.ok(Map.of("success", true, "data",
                Map.of("shouldEscalate", false, "escalateTo", "",
                    "reason", "No active escalation rule found")));
        }
        EscalationRule rule = rules.get(0);
        long elapsed = incident.getCreatedAt() == null ? 0 :
            Duration.between(incident.getCreatedAt(), Instant.now()).toMinutes();
        boolean shouldEscalate = !"RESOLVED".equals(incident.getStatus())
            && elapsed >= rule.getEscalationAfterMinutes();
        return ResponseEntity.ok(Map.of("success", true, "data",
            Map.of("shouldEscalate", shouldEscalate,
                "escalateTo", shouldEscalate ? rule.getEscalateTo() : "",
                "reason", shouldEscalate ? "Escalation time exceeded" : "Escalation time not reached")));
    }

    @PostMapping("/rules")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Map<String, Object>> createRule(@RequestBody EscalationRule rule) {
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(Map.of("success", true, "data", ruleRepository.save(rule)));
    }
}
