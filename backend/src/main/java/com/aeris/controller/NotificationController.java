package com.aeris.controller;

import com.aeris.repository.NotificationRepository;
import java.util.Map;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import com.aeris.exception.ApiException;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;

@RestController
@RequestMapping("/api/notifications")
public class NotificationController {
    private final NotificationRepository repository;

    public NotificationController(NotificationRepository repository) {
        this.repository = repository;
    }

    @GetMapping
    public ResponseEntity<Map<String, Object>> notifications(Authentication authentication) {
        var notifications = repository.findByRecipientIdOrderByCreatedAtDesc(authentication.getName());
        return ResponseEntity.ok(Map.of("success", true, "data", notifications));
    }

    @PatchMapping("/{id}/read")
    public ResponseEntity<Map<String, Object>> markRead(
        @PathVariable String id, Authentication authentication) {
        var notification = repository.findByIdAndRecipientId(id, authentication.getName())
            .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Notification not found"));
        notification.setRead(true);
        repository.save(notification);
        return ResponseEntity.ok(Map.of("success", true, "data", notification));
    }
}
