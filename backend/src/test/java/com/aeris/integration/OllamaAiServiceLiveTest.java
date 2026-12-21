package com.aeris.integration;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.anyDouble;
import static org.mockito.Mockito.when;

import com.aeris.integration.LocationService.NearbyResourcesResult;
import com.aeris.integration.LocationService.ReverseGeocodeResult;
import com.aeris.model.Incident;
import com.aeris.model.AiAnalysis;
import com.aeris.repository.IncidentRepository;
import com.aeris.service.IncidentEnrichmentService;
import com.mongodb.client.MongoClient;
import com.mongodb.client.MongoClients;
import java.time.Duration;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;

@EnabledIfEnvironmentVariable(named = "AERIS_RUN_LIVE_OLLAMA_TEST", matches = "true")
@SpringBootTest
class OllamaAiServiceLiveTest {
    private static final String DATABASE =
        "aeris_ollama_qa_" + UUID.randomUUID().toString().replace("-", "");

    @Autowired private IncidentRepository incidentRepository;
    @Autowired private IncidentEnrichmentService enrichmentService;
    @MockitoBean private LocationService locationService;

    @BeforeEach
    void isolateExternalLocationProviders() {
        when(locationService.reverseGeocode(anyDouble(), anyDouble()))
            .thenReturn(new ReverseGeocodeResult(null, false, "TEST_NOT_REQUESTED"));
        when(locationService.findNearbyResources(anyDouble(), anyDouble()))
            .thenReturn(new NearbyResourcesResult(List.of(), false, "TEST_NOT_REQUESTED"));
    }

    @DynamicPropertySource
    static void properties(DynamicPropertyRegistry registry) {
        registry.add("spring.mongodb.uri", () -> "mongodb://localhost:27017/" + DATABASE);
        registry.add("spring.mongodb.database", () -> DATABASE);
        registry.add("aeris.jwt.secret", () -> "qa-only-jwt-secret-at-least-32-bytes-long");
        registry.add("aeris.ollama.base-url", () ->
            System.getenv().getOrDefault("OLLAMA_BASE_URL", "http://localhost:11434"));
        registry.add("aeris.ollama.model", () -> System.getenv().getOrDefault("OLLAMA_MODEL", ""));
    }

    @AfterAll
    static void dropIsolatedDatabase() {
        try (MongoClient client = MongoClients.create("mongodb://localhost:27017")) {
            client.getDatabase(DATABASE).drop();
        }
    }

    @Test
    void analyzesIncidentAsynchronouslyAndPersistsValidatedOutput() throws Exception {
        Incident incident = new Incident();
        incident.setIncidentId("AERIS-LIVE-QA-" + UUID.randomUUID());
        incident.setLatitude(12.9716);
        incident.setLongitude(77.5946);
        incident.setDisasterType("other");
        incident.setDescription(
            "Synthetic test only: Heavy rain is flooding homes near a river. "
                + "Water is rising and two residents report difficulty breathing.");
        incident.setAiAnalysisStatus("PENDING");
        Incident saved = incidentRepository.save(incident);

        enrichmentService.enrich(saved.getId(), saved.getDescription(),
            saved.getLatitude(), saved.getLongitude());

        Incident analyzed = waitForAnalysis(saved.getId());
        assertEquals("COMPLETED", analyzed.getAiAnalysisStatus());
        assertTrue(analyzed.isAiAnalysisAvailable());
        assertNotNull(analyzed.getAiAnalysis());
        assertEquals("COMPLETED", analyzed.getAiAnalysis().status());
        assertEquals("flood", analyzed.getAiAnalysis().disasterType());
        assertTrue(analyzed.getAiAnalysis().summary().length() > 0);
        assertTrue(analyzed.getAiAnalysis().requiresHumanReview());
        assertEquals("other", analyzed.getDisasterType());
        assertEquals(saved.getDescription(), analyzed.getDescription());
    }

    private Incident waitForAnalysis(String incidentId) throws InterruptedException {
        long deadline = System.nanoTime() + Duration.ofSeconds(150).toNanos();
        Incident current;
        do {
            current = incidentRepository.findById(incidentId).orElseThrow();
            if (!"PENDING".equalsIgnoreCase(current.getAiAnalysisStatus())) return current;
            Thread.sleep(500);
        } while (System.nanoTime() < deadline);
        return current;
    }
}
