package com.aeris.controller;

import com.aeris.model.Resource;
import com.aeris.repository.ResourceRepository;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/resource")
public class LegacyResourceController {
    private final ResourceRepository repository;

    public LegacyResourceController(ResourceRepository repository) {
        this.repository = repository;
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('AUTHORITY', 'ADMIN')")
    public ResponseEntity<Map<String, Object>> create(@RequestBody Resource resource) {
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(Map.of("success", true, "data", repository.save(resource)));
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('AUTHORITY', 'ADMIN')")
    public ResponseEntity<Map<String, Object>> all() {
        return ResponseEntity.ok(Map.of("success", true, "data", repository.findAll()));
    }
}
