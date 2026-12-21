package com.aeris.controller;

import com.aeris.dto.SosRequest;
import com.aeris.service.IncidentService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import java.util.Map;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/sms")
public class SmsController {
    private final IncidentService incidentService;
    private final String webhookSecret;

    public SmsController(IncidentService incidentService,
                         @Value("${aeris.sms.webhook-secret:}") String webhookSecret) {
        this.incidentService = incidentService;
        this.webhookSecret = webhookSecret;
    }

    @PostMapping("/receive")
    public ResponseEntity<Map<String, Object>> receive(
        @Valid @RequestBody SmsReceiveRequest request,
        @RequestHeader(name = "X-SMS-Webhook-Secret", required = false) String providedSecret) {
        if (webhookSecret.isBlank()) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                "SMS webhook is not configured");
        }
        if (providedSecret == null ||
            !java.security.MessageDigest.isEqual(
                webhookSecret.getBytes(java.nio.charset.StandardCharsets.UTF_8),
                providedSecret.getBytes(java.nio.charset.StandardCharsets.UTF_8))) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid SMS webhook credentials");
        }
        SosRequest sos = new SosRequest(
            request.latitude(),
            request.longitude(),
            request.disasterType() == null ? "other" : request.disasterType(),
            request.message(),
            "sms", null);
        return ResponseEntity.status(HttpStatus.CREATED).body(incidentService.createSos(sos, null));
    }

    public record SmsReceiveRequest(
        @jakarta.validation.constraints.NotNull
        @DecimalMin("-90") @DecimalMax("90") Double latitude,
        @jakarta.validation.constraints.NotNull
        @DecimalMin("-180") @DecimalMax("180") Double longitude,
        @NotBlank @jakarta.validation.constraints.Size(max = 5000) String message,
        @jakarta.validation.constraints.Size(max = 30) String disasterType
    ) {}
}
