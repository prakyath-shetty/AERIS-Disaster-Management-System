package com.aeris.service;

import com.aeris.integration.LocationService;
import com.aeris.dto.SosRequest;
import com.aeris.dto.StatusUpdateRequest;
import com.aeris.dto.AssignmentRequest;
import com.aeris.exception.ApiException;
import com.aeris.model.Incident;
import com.aeris.model.IncidentHistory;
import com.aeris.model.Notification;
import com.aeris.model.Timeline;
import com.aeris.model.User;
import com.aeris.repository.IncidentRepository;
import com.aeris.repository.IncidentHistoryRepository;
import com.aeris.repository.NotificationRepository;
import com.aeris.repository.TimelineRepository;
import com.aeris.repository.UserRepository;
import java.time.Instant;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.springframework.data.domain.Sort;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.http.HttpStatus;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.core.task.TaskRejectedException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

@Service
public class IncidentService {
    private static final Logger log = LoggerFactory.getLogger(IncidentService.class);
    private final IncidentRepository incidentRepository;
    private final IncidentHistoryRepository historyRepository;
    private final TimelineRepository timelineRepository;
    private final NotificationRepository notificationRepository;
    private final UserRepository userRepository;
    private final IncidentEnrichmentService enrichmentService;
    private final SimpMessagingTemplate messagingTemplate;
    private final MongoTemplate mongoTemplate;

    public IncidentService(
        IncidentRepository incidentRepository,
        IncidentHistoryRepository historyRepository,
        TimelineRepository timelineRepository,
        NotificationRepository notificationRepository,
        UserRepository userRepository,
        IncidentEnrichmentService enrichmentService,
        SimpMessagingTemplate messagingTemplate,
        MongoTemplate mongoTemplate
    ) {
        this.incidentRepository = incidentRepository;
        this.historyRepository = historyRepository;
        this.timelineRepository = timelineRepository;
        this.notificationRepository = notificationRepository;
        this.userRepository = userRepository;
        this.enrichmentService = enrichmentService;
        this.messagingTemplate = messagingTemplate;
        this.mongoTemplate = mongoTemplate;
    }

    public Map<String, Object> createSos(SosRequest request, String reporterId) {
        List<Incident> duplicates = incidentRepository.findByDisasterTypeAndLatitudeBetweenAndLongitudeBetween(
            request.disasterType().toLowerCase(),
            request.latitude() - 0.01, request.latitude() + 0.01,
            request.longitude() - 0.01, request.longitude() + 0.01,
            Sort.by(Sort.Direction.DESC, "createdAt"));
        Incident duplicate = duplicates.stream()
            .filter(candidate -> !"resolved".equalsIgnoreCase(candidate.getStatus()))
            .findFirst()
            .orElse(null);
        if (duplicate != null) {
            duplicate.setReportCount((duplicate.getReportCount() == null ? 1 : duplicate.getReportCount()) + 1);
            duplicate.setCommunityConfidence(communityConfidence(duplicate.getReportCount()));
            duplicate.setPriorityScore(calculatePriorityScore(
                duplicate.getVerification(), duplicate.getCommunityConfidence()));
            duplicate.setUpdatedAt(Instant.now());
            if (reporterId != null) {
                if (duplicate.getReporterIds() == null) {
                    duplicate.setReporterIds(new ArrayList<>());
                    if (duplicate.getReporterId() != null) duplicate.getReporterIds().add(duplicate.getReporterId());
                }
                if (!duplicate.getReporterIds().contains(reporterId)) duplicate.getReporterIds().add(reporterId);
            }
            incidentRepository.save(duplicate);
            messagingTemplate.convertAndSend("/topic/incidents", duplicate);
            recordHistory(duplicate.getId(), "DUPLICATE_REPORT",
                "A matching report was received; total reports: " + duplicate.getReportCount(), reporterId);
            for (String linkedReporterId : reporterIds(duplicate)) {
                Notification notification = new Notification();
                notification.setRecipientId(linkedReporterId);
                notification.setIncidentId(duplicate.getId());
                notification.setTitle("Incident report updated");
                notification.setMessage("A matching report was added to incident " + duplicate.getIncidentId());
                notificationRepository.save(notification);
                messagingTemplate.convertAndSendToUser(
                    linkedReporterId, "/queue/incident-updates", duplicate);
            }
            return Map.of("success", true, "duplicate", true,
                "message", "Existing incident updated", "data", duplicate);
        }

        Incident incident = new Incident();
        incident.setIncidentId("AERIS-" + System.currentTimeMillis());
        incident.setLatitude(request.latitude());
        incident.setLongitude(request.longitude());
        incident.setLocationIntegrationStatus("PENDING");
        incident.setResourceIntegrationStatus("PENDING");
        incident.setDeviceId(request.deviceId());
        incident.setDisasterType(request.disasterType());
        incident.setDescription(request.description());
        incident.setSource(normalizeSource(request.source()));
        incident.setAiAnalysisAvailable(false);
        incident.setAiAnalysisStatus("PENDING");
        incident.setVerification(Map.of("verified", false, "confidence", 0,
            "reason", "AI analysis is pending"));
        incident.setCommunityConfidence(communityConfidence(1));
        incident.setPriorityScore(calculatePriorityScore(incident.getVerification(), incident.getCommunityConfidence()));
        incident.setStatus("pending");
        incident.setReporterId(reporterId);
        incident.setReporterIds(reporterId == null ? new ArrayList<>() : new ArrayList<>(List.of(reporterId)));
        incident.setDispatchAuthorities(dispatchAuthorities(request.disasterType()));
        incident.setDispatchPriority("MEDIUM");
        incident.setCreatedAt(Instant.now());
        incident.setUpdatedAt(Instant.now());

        assignAuthority(incident);
        incidentRepository.save(incident);
        addTimeline(incident.getId(), "SOS Created",
            "Emergency SOS received from citizen.", "System");
        recordHistory(incident.getId(), "SOS_CREATED", "Emergency report received", reporterId);
        addTimeline(incident.getId(), "AI Analysis Pending",
            "AI and location services are enriching this incident.", "System");

        String notificationMessage = "New " + incident.getDisasterType() + " incident " + incident.getIncidentId();
        userRepository.findByRoleIgnoreCase("authority").forEach(authority -> {
            Notification notification = new Notification();
            notification.setRecipientId(authority.getId());
            notification.setIncidentId(incident.getId());
            notification.setTitle("New SOS report");
            notification.setMessage(notificationMessage);
            notificationRepository.save(notification);
        });
        if (reporterId != null) {
            Notification citizenNotification = new Notification();
            citizenNotification.setRecipientId(reporterId);
            citizenNotification.setIncidentId(incident.getId());
            citizenNotification.setTitle("Your emergency report was received");
            citizenNotification.setMessage("Incident " + incident.getIncidentId() + " is now pending review.");
            notificationRepository.save(citizenNotification);
            messagingTemplate.convertAndSendToUser(reporterId, "/queue/incident-updates", incident);
        }
        messagingTemplate.convertAndSend("/topic/incidents", incident);
        String analysisDescription = request.description() == null || request.description().isBlank()
            ? "Emergency SOS triggered at reported location" : request.description();
        try {
            enrichmentService.enrich(incident.getId(), analysisDescription,
                request.latitude(), request.longitude());
        } catch (TaskRejectedException exception) {
            log.warn("Enrichment queue is full for incident {}", incident.getId());
            incident.setAiAnalysisStatus("UNAVAILABLE");
            incident.setLocationIntegrationStatus("UNAVAILABLE");
            incident.setResourceIntegrationStatus("UNAVAILABLE");
            incident.setUpdatedAt(Instant.now());
            incidentRepository.save(incident);
            addTimeline(incident.getId(), "Automated Enrichment Unavailable",
                "The enrichment queue is at capacity; authority review is required.", "System");
            recordHistory(incident.getId(), "ENRICHMENT_UNAVAILABLE",
                "The enrichment queue is at capacity; authority review is required.", null);
            for (String linkedReporterId : reporterIds(incident)) {
                messagingTemplate.convertAndSendToUser(
                    linkedReporterId, "/queue/incident-updates", incident);
            }
            messagingTemplate.convertAndSend("/topic/incidents", incident);
        }

        return Map.of("success", true, "duplicate", false, "data", incident);
    }

    public List<Incident> getIncidents() {
        return incidentRepository.findAll(Sort.by(Sort.Direction.DESC, "priorityScore", "createdAt"));
    }

    public List<Incident> searchIncidents(String status, String disasterType, String query,
                                          Instant from, Instant to, String reporterId) {
        List<Criteria> filters = new ArrayList<>();
        if (status != null && !status.isBlank()) {
            filters.add(Criteria.where("status").regex("^" + java.util.regex.Pattern.quote(status) + "$", "i"));
        }
        if (disasterType != null && !disasterType.isBlank()) {
            filters.add(Criteria.where("disasterType").regex("^"
                + java.util.regex.Pattern.quote(disasterType) + "$", "i"));
        }
        if (query != null && !query.isBlank()) {
            String escaped = java.util.regex.Pattern.quote(query.trim());
            filters.add(new Criteria().orOperator(
                Criteria.where("incidentId").regex(escaped, "i"),
                Criteria.where("description").regex(escaped, "i"),
                Criteria.where("locationName").regex(escaped, "i")));
        }
        if (from != null || to != null) {
            Criteria date = Criteria.where("createdAt");
            if (from != null) date.gte(from);
            if (to != null) date.lte(to);
            filters.add(date);
        }
        if (reporterId != null) filters.add(new Criteria().orOperator(
            Criteria.where("reporterId").is(reporterId),
            Criteria.where("reporterIds").is(reporterId)));
        Query mongoQuery = new Query();
        if (!filters.isEmpty()) mongoQuery.addCriteria(new Criteria().andOperator(filters));
        mongoQuery.with(Sort.by(Sort.Direction.DESC, "priorityScore", "createdAt"));
        return mongoTemplate.find(mongoQuery, Incident.class);
    }

    public List<Incident> getCitizenIncidents(String userId) {
        Map<String, Incident> incidents = new LinkedHashMap<>();
        incidentRepository.findByReporterIdOrderByCreatedAtDesc(userId)
            .forEach(incident -> incidents.put(incident.getId(), incident));
        incidentRepository.findByReporterIdsContainingOrderByCreatedAtDesc(userId)
            .forEach(incident -> incidents.put(incident.getId(), incident));
        return incidents.values().stream()
            .sorted((first, second) -> second.getCreatedAt().compareTo(first.getCreatedAt()))
            .toList();
    }

    public List<Incident> getAssignedIncidents(String authorityId) {
        return incidentRepository.findByAssignedToOrderByCreatedAtDesc(authorityId);
    }

    public Incident getIncident(String id) {
        return incidentRepository.findById(id).orElseThrow(
            () -> new ApiException(HttpStatus.NOT_FOUND, "Incident not found"));
    }

    public Incident updateStatus(String id, StatusUpdateRequest request, String userId) {
        Incident incident = getIncident(id);
        User user = userRepository.findById(userId).orElse(null);
        String oldStatus = incident.getStatus();
        incident.setStatus(request.status().toLowerCase());
        if (request.authorityNote() != null && !request.authorityNote().isBlank()) {
            String previousNote = incident.getAuthorityNote();
            incident.setAuthorityNote(previousNote == null || previousNote.isBlank()
                ? request.authorityNote() : previousNote + "\n" + request.authorityNote());
        }
        incident.setUpdatedBy(user == null ? "Authority" : user.getName());
        incident.setUpdatedAt(Instant.now());
        incidentRepository.save(incident);
        recordHistory(id, "STATUS_CHANGED",
            "Status changed from " + oldStatus + " to " + incident.getStatus(), userId);
        addTimeline(id, "Status Updated", "Status changed to " + request.status().toLowerCase(),
            user == null ? "Authority" : user.getName());
        if (request.authorityNote() != null && !request.authorityNote().isBlank()) {
            addTimeline(id, "Authority Note Added", request.authorityNote(),
                user == null ? "Authority" : user.getName());
            recordHistory(id, "AUTHORITY_NOTE_ADDED", request.authorityNote(), userId);
        }
        messagingTemplate.convertAndSend("/topic/incidents", incident);
        for (String reporterId : reporterIds(incident)) {
            Notification notification = new Notification();
            notification.setRecipientId(reporterId);
            notification.setIncidentId(id);
            notification.setTitle("Incident status updated");
            notification.setMessage("Your report is now " + incident.getStatus() + ".");
            notificationRepository.save(notification);
            messagingTemplate.convertAndSendToUser(reporterId, "/queue/incident-updates", incident);
        }
        return incident;
    }

    public Incident assignIncident(String id, AssignmentRequest request, String actorId) {
        Incident incident = getIncident(id);
        User authority = userRepository.findById(request.authorityId())
            .filter(user -> "AUTHORITY".equalsIgnoreCase(user.getRole()))
            .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "Authority not found"));
        String previous = incident.getAssignedTo();
        incident.setAssignedTo(authority.getId());
        incident.setUpdatedAt(Instant.now());
        incidentRepository.save(incident);
        String actorName = userRepository.findById(actorId).map(User::getName).orElse("Administrator");
        addTimeline(id, "Authority Assigned", "Assigned to " + authority.getName(), actorName);
        recordHistory(id, "AUTHORITY_ASSIGNED",
            "Assignment changed from " + (previous == null ? "unassigned" : previous) +
                " to " + authority.getName(), actorId);
        Notification notification = new Notification();
        notification.setRecipientId(authority.getId());
        notification.setIncidentId(id);
        notification.setTitle("Incident assigned");
        notification.setMessage("You have been assigned incident " + incident.getIncidentId());
        notificationRepository.save(notification);
        for (String reporterId : reporterIds(incident)) {
            Notification citizenNotification = new Notification();
            citizenNotification.setRecipientId(reporterId);
            citizenNotification.setIncidentId(incident.getId());
            citizenNotification.setTitle("Your report has been assigned");
            citizenNotification.setMessage("Your incident is assigned for response.");
            notificationRepository.save(citizenNotification);
            messagingTemplate.convertAndSendToUser(reporterId, "/queue/incident-updates", incident);
        }
        messagingTemplate.convertAndSend("/topic/incidents", incident);
        return incident;
    }

    public void addHistoryNote(String incidentId, String note, String actorId) {
        recordHistory(incidentId, "AUTHORITY_NOTE_ADDED", note, actorId);
    }

    public List<IncidentHistory> getHistory(String incidentId) {
        return historyRepository.findByIncidentIdOrderByCreatedAtAsc(incidentId);
    }

    public List<Timeline> getTimeline(String incidentId) {
        return timelineRepository.findByIncidentIdOrderByCreatedAtAsc(incidentId);
    }

    public void addTimeline(String incidentId, String title, String description, String createdBy) {
        Timeline timeline = new Timeline();
        timeline.setIncidentId(incidentId);
        timeline.setTitle(title);
        timeline.setDescription(description);
        timeline.setCreatedBy(createdBy);
        timelineRepository.save(timeline);
    }

    private void recordHistory(String incidentId, String action, String details, String actorId) {
        IncidentHistory entry = new IncidentHistory();
        entry.setIncidentId(incidentId);
        entry.setAction(action);
        entry.setDetails(details);
        entry.setActorId(actorId);
        entry.setActorName(actorId == null ? "System" :
            userRepository.findById(actorId).map(User::getName).orElse("User"));
        historyRepository.save(entry);
    }

    private List<String> reporterIds(Incident incident) {
        if (incident.getReporterIds() != null && !incident.getReporterIds().isEmpty()) {
            return incident.getReporterIds();
        }
        return incident.getReporterId() == null ? List.of() : List.of(incident.getReporterId());
    }

    public Map<String, Object> dashboardStats() {
        Incident highest = incidentRepository.findFirstByOrderByPriorityScoreDesc().orElse(null);
        Map<String, Object> data = new LinkedHashMap<>();
        data.put("totalIncidents", incidentRepository.count());
        data.put("pending", incidentRepository.countByStatus("pending")
            + incidentRepository.countByStatus("PENDING"));
        data.put("responding", incidentRepository.countByStatus("responding")
            + incidentRepository.countByStatus("RESPONDING"));
        data.put("resolved", incidentRepository.countByStatus("resolved")
            + incidentRepository.countByStatus("RESOLVED"));
        data.put("highPriority", incidentRepository.countByPriorityScoreGreaterThanEqual(80));
        data.put("highestPriority", highest);
        return data;
    }

    public List<Map<String, Object>> hotspots(List<Incident> incidents) {
        List<Map<String, Object>> hotspots = new ArrayList<>();
        for (Incident incident : incidents) {
            int count = 0;
            for (Incident other : incidents) {
                if (other.getLatitude() != null && other.getLongitude() != null
                    && LocationService.haversineKm(incident.getLatitude(), incident.getLongitude(),
                        other.getLatitude(), other.getLongitude()) <= 2) {
                    count++;
                }
            }
            if (count >= 3) {
                hotspots.add(Map.of("location", incident.getLocationName() == null
                        ? incident.getLatitude() + "," + incident.getLongitude() : incident.getLocationName(),
                    "incidentCount", count,
                    "latitude", incident.getLatitude(),
                    "longitude", incident.getLongitude()));
            }
        }
        return hotspots;
    }

    private void assignAuthority(Incident incident) {
        String department = switch (incident.getDisasterType()) {
            case "fire" -> "fire";
            case "medical" -> "medical";
            case "flood", "earthquake", "landslide", "cyclone" -> "disaster";
            default -> "disaster";
        };
        userRepository.findFirstByRoleIgnoreCaseAndDepartmentIgnoreCaseAndAvailability("authority", department, true)
            .ifPresent(user -> incident.setAssignedTo(user.getId()));
    }

    private int communityConfidence(int reportCount) {
        if (reportCount >= 5) return 95;
        if (reportCount >= 3) return 80;
        if (reportCount >= 2) return 60;
        return 40;
    }

    private int calculatePriorityScore(Map<String, Object> verification, int communityConfidence) {
        int aiConfidence = verification == null
            ? 0 : ((Number) verification.getOrDefault("confidence", 0)).intValue();
        return (int) Math.round(aiConfidence * 0.6 + communityConfidence * 0.4);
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

    private String priorityFromSeverity(String severity) {
        return switch (severity) {
            case "critical" -> "CRITICAL";
            case "high" -> "HIGH";
            case "medium" -> "MEDIUM";
            default -> "LOW";
        };
    }

    private String normalizeSource(String source) {
        if (source == null) return "app";
        return List.of("app", "sms", "offline").contains(source.toLowerCase()) ? source.toLowerCase() : "app";
    }
}
