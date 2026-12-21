package com.aeris.service;

import com.aeris.model.Incident;
import com.aeris.model.Notification;
import com.aeris.repository.EscalationRuleRepository;
import com.aeris.repository.IncidentRepository;
import com.aeris.repository.NotificationRepository;
import com.aeris.repository.UserRepository;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

@Service
public class EscalationScheduler {
    private final IncidentRepository incidentRepository;
    private final EscalationRuleRepository ruleRepository;
    private final NotificationRepository notificationRepository;
    private final UserRepository userRepository;
    private final IncidentService incidentService;
    private final SimpMessagingTemplate messagingTemplate;

    public EscalationScheduler(
        IncidentRepository incidentRepository,
        EscalationRuleRepository ruleRepository,
        NotificationRepository notificationRepository,
        UserRepository userRepository,
        IncidentService incidentService,
        SimpMessagingTemplate messagingTemplate,
        @Value("${aeris.escalation.enabled:true}") boolean enabled
    ) {
        this.incidentRepository = incidentRepository;
        this.ruleRepository = ruleRepository;
        this.notificationRepository = notificationRepository;
        this.userRepository = userRepository;
        this.incidentService = incidentService;
        this.messagingTemplate = messagingTemplate;
        this.enabled = enabled;
    }

    private final boolean enabled;

    @Scheduled(fixedDelayString = "${aeris.escalation.interval-ms:60000}")
    public void processEscalations() {
        if (!enabled) return;
        List<Incident> open = incidentRepository.findByStatusIn(
            List.of("pending", "PENDING", "responding", "RESPONDING"));
        Instant now = Instant.now();
        for (Incident incident : open) {
            if (incident.getEscalatedAt() != null || incident.getCreatedAt() == null) continue;
            var rules = ruleRepository
                .findByDisasterTypeAndSeverityAndActiveOrderByEscalationAfterMinutesAsc(
                    incident.getDisasterType(), incident.getSeverity(), true);
            if (rules.isEmpty()) continue;
            var rule = rules.get(0);
            if (Duration.between(incident.getCreatedAt(), now).toMinutes()
                < rule.getEscalationAfterMinutes()) continue;

            incident.setEscalatedTo(rule.getEscalateTo());
            incident.setEscalatedAt(now);
            incident.setUpdatedAt(now);
            incidentRepository.save(incident);
            incidentService.addTimeline(incident.getId(), "Incident Escalated",
                "Escalated to " + rule.getEscalateTo() + " based on response-time rule.", "System");
            userRepository.findByRoleIgnoreCase("authority").forEach(authority -> {
                Notification notification = new Notification();
                notification.setRecipientId(authority.getId());
                notification.setIncidentId(incident.getId());
                notification.setTitle("Incident escalation");
                notification.setMessage("Incident " + incident.getIncidentId()
                    + " requires escalation to " + rule.getEscalateTo());
                notification.setCategory("escalation");
                notificationRepository.save(notification);
            });
            messagingTemplate.convertAndSend("/topic/incidents", incident);
        }
    }
}
