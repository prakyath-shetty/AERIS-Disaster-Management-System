package com.aeris.controller;

import com.aeris.model.EmergencyResource;
import com.aeris.repository.EmergencyResourceRepository;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/resources")
public class ResourceController {
    private final EmergencyResourceRepository repository;

    public ResourceController(EmergencyResourceRepository repository) {
        this.repository = repository;
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('AUTHORITY', 'ADMIN')")
    public ResponseEntity<Map<String, Object>> create(@RequestBody EmergencyResource resource) {
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(Map.of("success", true, "data", repository.save(resource)));
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('AUTHORITY', 'ADMIN')")
    public ResponseEntity<Map<String, Object>> all() {
        return ResponseEntity.ok(Map.of("success", true, "data", repository.findAll()));
    }

    @GetMapping("/department/{department}")
    @PreAuthorize("hasAnyRole('AUTHORITY', 'ADMIN')")
    public ResponseEntity<Map<String, Object>> department(@PathVariable String department) {
        return ResponseEntity.ok(Map.of("success", true,
            "data", repository.findByDepartmentAndStatus(department, "available")));
    }

    @PatchMapping("/dispatch/{resourceId}/{incidentId}")
    @PreAuthorize("hasAnyRole('AUTHORITY', 'ADMIN')")
    public ResponseEntity<Map<String, Object>> dispatch(
        @PathVariable String resourceId, @PathVariable String incidentId) {
        EmergencyResource resource = repository.findById(resourceId)
            .orElseThrow(() -> new RuntimeException("Resource not found"));
        resource.setStatus("dispatched");
        resource.setAssignedIncident(incidentId);
        return ResponseEntity.ok(Map.of("success", true, "data", repository.save(resource)));
    }

    @PatchMapping("/release/{resourceId}")
    @PreAuthorize("hasAnyRole('AUTHORITY', 'ADMIN')")
    public ResponseEntity<Map<String, Object>> release(@PathVariable String resourceId) {
        EmergencyResource resource = repository.findById(resourceId)
            .orElseThrow(() -> new RuntimeException("Resource not found"));
        resource.setStatus("available");
        resource.setAssignedIncident(null);
        return ResponseEntity.ok(Map.of("success", true, "data", repository.save(resource)));
    }
}
