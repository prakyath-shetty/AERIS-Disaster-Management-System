package com.aeris.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.aeris.integration.LocationService;
import com.aeris.integration.OllamaAiService;
import com.aeris.model.Incident;
import com.aeris.model.AiAnalysis;
import com.aeris.repository.IncidentHistoryRepository;
import com.aeris.repository.IncidentRepository;
import com.aeris.repository.TimelineRepository;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.messaging.simp.SimpMessagingTemplate;

@ExtendWith(MockitoExtension.class)
class IncidentEnrichmentServiceTest {
    @Mock private IncidentRepository incidentRepository;
    @Mock private IncidentHistoryRepository historyRepository;
    @Mock private TimelineRepository timelineRepository;
    @Mock private OllamaAiService aiService;
    @Mock private LocationService locationService;
    @Mock private SimpMessagingTemplate messagingTemplate;
    @InjectMocks private IncidentEnrichmentService enrichmentService;

    @Test
    void storesAnalysisSeparatelyWithoutChangingCitizenReport() {
        Incident incident = incident();
        AiAnalysis analysis = new AiAnalysis(
            "flood", "high", "Water is rising around homes.",
            "Rising water is affecting homes.",
            new AiAnalysis.PriorityRecommendation("URGENT", "Prompt assessment is recommended."),
            List.of("Rescue team"), List.of("Verify the water level"),
            true, "COMPLETED", true
        );
        when(incidentRepository.findById("incident-id")).thenReturn(Optional.of(incident));
        when(aiService.analyze("Citizen-reported details")).thenReturn(analysis);
        when(locationService.reverseGeocode(12.0, 77.0))
            .thenReturn(new LocationService.ReverseGeocodeResult(null, false, "SERVICE_UNAVAILABLE"));
        when(locationService.findNearbyResources(12.0, 77.0))
            .thenReturn(new LocationService.NearbyResourcesResult(List.of(), false, "API_KEY_NOT_CONFIGURED"));

        enrichmentService.enrich("incident-id", "Citizen-reported details", 12.0, 77.0);

        ArgumentCaptor<Incident> saved = ArgumentCaptor.forClass(Incident.class);
        verify(incidentRepository).save(saved.capture());
        assertEquals("other", saved.getValue().getDisasterType());
        assertEquals("Citizen-reported details", saved.getValue().getDescription());
        assertEquals("high", saved.getValue().getSeverity());
        assertEquals("COMPLETED", saved.getValue().getAiAnalysisStatus());
        assertEquals("flood", saved.getValue().getAiAnalysis().disasterType());
        assertEquals(80, saved.getValue().getPriorityScore());
        assertFalse((Boolean) saved.getValue().getVerification().get("verified"));
        assertTrue(saved.getValue().getAiAnalysis().requiresHumanReview());
    }

    @Test
    void unavailableAnalysisDoesNotInventOrReplaceIncidentDetails() {
        Incident incident = incident();
        incident.setSeverity("low");
        when(incidentRepository.findById("incident-id")).thenReturn(Optional.of(incident));
        when(aiService.analyze("Citizen-reported details")).thenReturn(AiAnalysis.unavailable());
        when(locationService.reverseGeocode(12.0, 77.0))
            .thenReturn(new LocationService.ReverseGeocodeResult(null, false, "SERVICE_UNAVAILABLE"));
        when(locationService.findNearbyResources(12.0, 77.0))
            .thenReturn(new LocationService.NearbyResourcesResult(List.of(), false, "API_KEY_NOT_CONFIGURED"));

        enrichmentService.enrich("incident-id", "Citizen-reported details", 12.0, 77.0);

        ArgumentCaptor<Incident> saved = ArgumentCaptor.forClass(Incident.class);
        verify(incidentRepository).save(saved.capture());
        assertEquals("other", saved.getValue().getDisasterType());
        assertEquals("Citizen-reported details", saved.getValue().getDescription());
        assertEquals("low", saved.getValue().getSeverity());
        assertEquals("UNAVAILABLE", saved.getValue().getAiAnalysisStatus());
        assertFalse(saved.getValue().isAiAnalysisAvailable());
        assertNull(saved.getValue().getAiAnalysis());
        assertNull(saved.getValue().getAiSummary());
        assertEquals(Map.of(
            "verified", false,
            "confidence", 0,
            "reason", "AI analysis unavailable; authority review required"
        ), saved.getValue().getVerification());
    }

    @Test
    void storesTheNearestResourceOfEachTypeAndKeepsAllCandidates() {
        Incident incident = incident();
        AiAnalysis analysis = new AiAnalysis(
            "flood", "high", "Water is rising.",
            "Rising water is affecting homes.",
            new AiAnalysis.PriorityRecommendation("URGENT", "Prompt assessment is recommended."),
            List.of("Rescue team"), List.of("Verify the water level"),
            true, "COMPLETED", true
        );
        List<Map<String, Object>> nearbyResources = List.of(
            Map.of("name", "Nearest Shelter", "type", "shelter", "distanceKm", 1.2),
            Map.of("name", "Nearest Hospital", "type", "hospital", "distanceKm", 2.4),
            Map.of("name", "Farther Shelter", "type", "shelter", "distanceKm", 4.8)
        );
        when(incidentRepository.findById("incident-id")).thenReturn(Optional.of(incident));
        when(aiService.analyze("Citizen-reported details")).thenReturn(analysis);
        when(locationService.reverseGeocode(12.0, 77.0))
            .thenReturn(new LocationService.ReverseGeocodeResult("Test location", true, "AVAILABLE"));
        when(locationService.findNearbyResources(12.0, 77.0))
            .thenReturn(new LocationService.NearbyResourcesResult(nearbyResources, true, "AVAILABLE"));

        enrichmentService.enrich("incident-id", "Citizen-reported details", 12.0, 77.0);

        ArgumentCaptor<Incident> saved = ArgumentCaptor.forClass(Incident.class);
        verify(incidentRepository).save(saved.capture());
        assertEquals(3, saved.getValue().getNearestResources().size());
        assertEquals("Nearest Shelter", saved.getValue().getNearestShelter().get("name"));
        assertEquals("Nearest Hospital", saved.getValue().getNearestHospital().get("name"));
    }

    private Incident incident() {
        Incident incident = new Incident();
        incident.setId("incident-id");
        incident.setIncidentId("AERIS-QA-1");
        incident.setDisasterType("other");
        incident.setDescription("Citizen-reported details");
        incident.setLatitude(12.0);
        incident.setLongitude(77.0);
        incident.setCommunityConfidence(40);
        incident.setVerification(Map.of("verified", false, "confidence", 0));
        incident.setAiAnalysisStatus("PENDING");
        return incident;
    }
}
