package com.aeris.service;

import com.aeris.integration.LocationService;
import com.aeris.integration.OllamaAiService;
import com.aeris.model.AiAnalysis;
import com.aeris.model.Incident;
import com.aeris.model.IncidentHistory;
import com.aeris.model.Timeline;
import com.aeris.repository.IncidentHistoryRepository;
import com.aeris.repository.IncidentRepository;
import com.aeris.repository.TimelineRepository;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

@Service
public class IncidentEnrichmentService {
    private static final Logger log = LoggerFactory.getLogger(IncidentEnrichmentService.class);
    private final IncidentRepository incidentRepository;
    private final IncidentHistoryRepository historyRepository;
    private final TimelineRepository timelineRepository;
    private final OllamaAiService aiService;
    private final LocationService locationService;
    private final SimpMessagingTemplate messagingTemplate;

    public IncidentEnrichmentService(
        IncidentRepository incidentRepository,
        IncidentHistoryRepository historyRepository,
        TimelineRepository timelineRepository,
        OllamaAiService aiService,
        LocationService locationService,
        SimpMessagingTemplate messagingTemplate
    ) {
        this.incidentRepository = incidentRepository;
        this.historyRepository = historyRepository;
        this.timelineRepository = timelineRepository;
        this.aiService = aiService;
        this.locationService = locationService;
        this.messagingTemplate = messagingTemplate;
    }

    @Async("incidentEnrichmentExecutor")
    public void enrich(String incidentId, String description, double latitude, double longitude) {
        try {
            AiAnalysis ai = aiService.analyze(description);
            var geocoding = locationService.reverseGeocode(latitude, longitude);
            var resources = locationService.findNearbyResources(latitude, longitude);
            Incident incident = incidentRepository.findById(incidentId).orElse(null);
            if (incident == null) return;

            incident.setAiAnalysisAvailable(ai.available());
            incident.setAiAnalysisStatus(ai.status());
            if (ai.available()) {
                incident.setAiAnalysis(ai);
                incident.setSeverity(ai.severity());
                incident.setAiSummary(ai.summary());
                incident.setRecommendedResources(ai.recommendedResources());
                incident.setPriorityScore(ai.priorityScore());
                incident.setDispatchPriority(priorityFromSeverity(ai.severity()));
                incident.setVerification(Map.of(
                    "verified", false,
                    "confidence", 0,
                    "reason", "AI recommendations require authority review"
                ));
            } else {
                incident.setAiAnalysis(null);
                incident.setVerification(Map.of(
                    "verified", false,
                    "confidence", 0,
                    "reason", "AI analysis unavailable; authority review required"
                ));
            }
            incident.setDispatchAuthorities(dispatchAuthorities(incident.getDisasterType()));
            incident.setLocationName(geocoding.locationName());
            incident.setLocationIntegrationStatus(geocoding.status());
            incident.setNearestResources(resources.resources());
            incident.setResourceIntegrationStatus(resources.status());
            for (Map<String, Object> resource : resources.resources()) {
                switch (String.valueOf(resource.get("type"))) {
                    case "hospital" -> {
                        if (incident.getNearestHospital() == null) incident.setNearestHospital(resource);
                    }
                    case "fire_station" -> {
                        if (incident.getNearestFireStation() == null) incident.setNearestFireStation(resource);
                    }
                    case "police_station" -> {
                        if (incident.getNearestPoliceStation() == null) incident.setNearestPoliceStation(resource);
                    }
                    case "shelter" -> {
                        if (incident.getNearestShelter() == null) incident.setNearestShelter(resource);
                    }
                    default -> { }
                }
            }
            incident.setUpdatedAt(Instant.now());
            incidentRepository.save(incident);

            addTimeline(incidentId, ai.available() ? "AI Analysis Completed" : "AI Analysis Unavailable",
                ai.available()
                    ? "AI recommendations saved; authority review is required."
                    : "Automated assessment is unavailable; authority review is required.");
            addTimeline(incidentId, "Location Enrichment Completed",
                "Reverse geocoding: " + geocoding.status() + "; nearby resources: " + resources.status() + ".");
            recordHistory(incidentId, ai.available() ? "AI_ANALYSIS_COMPLETED" : "AI_ANALYSIS_UNAVAILABLE",
                ai.available() ? "AI-assisted analysis completed" : "AI service unavailable; manual review required");
            messagingTemplate.convertAndSend("/topic/incidents", incident);
            List<String> reporterIds = incident.getReporterIds() == null || incident.getReporterIds().isEmpty()
                ? (incident.getReporterId() == null ? List.of() : List.of(incident.getReporterId()))
                : incident.getReporterIds();
            for (String reporterId : reporterIds) {
                messagingTemplate.convertAndSendToUser(
                    reporterId, "/queue/incident-updates", incident);
            }
        } catch (Exception exception) {
            log.error("Incident enrichment failed for {}", incidentId, exception);
        }
    }

    private void addTimeline(String incidentId, String title, String description) {
        Timeline event = new Timeline();
        event.setIncidentId(incidentId);
        event.setTitle(title);
        event.setDescription(description);
        event.setCreatedBy("System");
        timelineRepository.save(event);
    }

    private void recordHistory(String incidentId, String action, String details) {
        IncidentHistory history = new IncidentHistory();
        history.setIncidentId(incidentId);
        history.setAction(action);
        history.setDetails(details);
        history.setActorName("System");
        historyRepository.save(history);
    }

    private String priorityFromSeverity(String severity) {
        return switch (severity) {
            case "critical" -> "CRITICAL";
            case "high" -> "HIGH";
            case "medium" -> "MEDIUM";
            default -> "LOW";
        };
    }

    private List<String> dispatchAuthorities(String disasterType) {
        return switch (disasterType.toLowerCase()) {
            case "fire" -> List.of("Fire Department", "Ambulance", "Police");
            case "medical" -> List.of("Ambulance", "Hospital");
            case "flood" -> List.of("Police", "Disaster Response Force", "Relief Team");
            case "earthquake" -> List.of("Fire Department", "Ambulance", "Police", "NDRF");
            default -> List.of("Emergency Control Room");
        };
    }
}
