package com.aeris.integration;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.anyDouble;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.doNothing;

import com.aeris.config.AdminBootstrap;
import com.aeris.model.Incident;
import com.aeris.model.User;
import com.aeris.model.AiAnalysis;
import com.aeris.model.AiAnalysis.PriorityRecommendation;
import com.aeris.repository.IncidentRepository;
import com.aeris.repository.UserRepository;
import com.aeris.service.IncidentEnrichmentService;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.mongodb.client.MongoClient;
import com.mongodb.client.MongoClients;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class AerisWorkflowIntegrationTest {
    private static final String DATABASE =
        "aeris_qa_" + UUID.randomUUID().toString().replace("-", "");
    private static final String ADMIN_EMAIL = "qa-admin@example.invalid";
    private static final String ADMIN_PASSWORD = "qa-admin-password-only";
    private static final String JWT_SECRET = "qa-only-jwt-secret-at-least-32-bytes-long";

    @LocalServerPort private int port;
    @Autowired private ObjectMapper objectMapper;
    @Autowired private MongoTemplate mongoTemplate;
    @Autowired private IncidentRepository incidentRepository;
    @Autowired private UserRepository userRepository;
    @Autowired private PasswordEncoder passwordEncoder;
    @MockitoBean private AdminBootstrap adminBootstrap;
    @MockitoBean private IncidentEnrichmentService enrichmentService;
    private final HttpClient http = HttpClient.newHttpClient();

    @DynamicPropertySource
    static void properties(DynamicPropertyRegistry registry) {
        registry.add("spring.mongodb.uri", () -> "mongodb://localhost:27017/" + DATABASE);
        registry.add("spring.mongodb.database", () -> DATABASE);
        registry.add("aeris.jwt.secret", () -> JWT_SECRET);
        registry.add("aeris.admin.email", () -> ADMIN_EMAIL);
        registry.add("aeris.admin.password", () -> ADMIN_PASSWORD);
        registry.add("aeris.admin.phone", () -> "+10000000001");
        registry.add("aeris.admin.name", () -> "QA Administrator");
    }

    @BeforeEach
    void disableExternalEnrichmentCalls() {
        doNothing().when(enrichmentService)
            .enrich(anyString(), anyString(), anyDouble(), anyDouble());
    }

    @AfterAll
    static void dropIsolatedDatabase() {
        try (MongoClient client = MongoClients.create("mongodb://localhost:27017")) {
            client.getDatabase(DATABASE).drop();
        }
    }

    @Test
    void citizenAuthorityAndAdminFlowsPersistDataAndEnforceRoles() throws Exception {
        assertEquals(DATABASE, mongoTemplate.getDb().getName());
        assertEquals(HttpStatus.OK, get("/api/health", null).status());
        assertTrue(userRepository.findByEmailIgnoreCase(ADMIN_EMAIL).isEmpty());
        User admin = new User();
        admin.setName("QA Administrator");
        admin.setPhone("+10000000001");
        admin.setEmail(ADMIN_EMAIL);
        admin.setPassword(passwordEncoder.encode(ADMIN_PASSWORD));
        admin.setRole("ADMIN");
        userRepository.save(admin);

        String adminToken = login(ADMIN_EMAIL, ADMIN_PASSWORD).get("token").toString();
        Map<String, Object> adminUsers = request(
            HttpMethod.GET, "/api/auth/users", null, adminToken, HttpStatus.OK);
        assertFalse(list(adminUsers.get("data")).isEmpty());

        Map<String, Object> authorityResponse = request(HttpMethod.POST, "/api/auth/register", Map.of(
            "name", "QA Authority",
            "phone", "+10000000002",
            "email", "qa-authority@example.invalid",
            "password", "qa-authority-password",
            "department", "disaster",
            "role", "AUTHORITY"
        ), adminToken, HttpStatus.CREATED);
        String authorityId = id(data(authorityResponse));
        String authorityToken = login("qa-authority@example.invalid", "qa-authority-password")
            .get("token").toString();
        assertEquals(HttpStatus.OK, get("/api/dashboard/stats", authorityToken).status());

        request(HttpMethod.POST, "/api/auth/citizen/register", Map.of(
            "name", "QA Citizen One",
            "phone", "+10000000003",
            "email", "qa-citizen-one@example.invalid",
            "password", "qa-citizen-password"
        ), null, HttpStatus.CREATED);
        request(HttpMethod.POST, "/api/auth/citizen/register", Map.of(
            "name", "QA Citizen Two",
            "phone", "+10000000004",
            "email", "qa-citizen-two@example.invalid",
            "password", "qa-citizen-password"
        ), null, HttpStatus.CREATED);
        String citizenOneToken = login("qa-citizen-one@example.invalid", "qa-citizen-password")
            .get("token").toString();
        String citizenTwoToken = login("qa-citizen-two@example.invalid", "qa-citizen-password")
            .get("token").toString();

        assertEquals(HttpStatus.FORBIDDEN, get("/api/dashboard/stats", citizenOneToken).status());
        assertEquals(HttpStatus.FORBIDDEN, get("/api/auth/users", citizenOneToken).status());
        ApiResponse unauthorizedRegistration = requestEntity(HttpMethod.POST, "/api/auth/register", Map.of(
            "name", "Unauthorized Authority",
            "phone", "+10000000005",
            "email", "unauthorized@example.invalid",
            "password", "qa-password"
        ), citizenOneToken);
        assertEquals(HttpStatus.FORBIDDEN, unauthorizedRegistration.status());

        Map<String, Object> sosResponse = request(HttpMethod.POST, "/api/incident/sos", Map.of(
            "latitude", 12.9716,
            "longitude", 77.5946,
            "disasterType", "fire",
            "description", "QA workflow report, isolated database",
            "source", "app",
            "deviceId", "qa-device-one"
        ), citizenOneToken, HttpStatus.CREATED);
        Map<String, Object> incident = data(sosResponse);
        String incidentId = id(incident);
        assertEquals(1, ((Number) incident.get("reportCount")).intValue());
        assertEquals(1, mongoTemplate.findById(incidentId, Incident.class).getReportCount());

        Map<String, Object> duplicate = request(HttpMethod.POST, "/api/incident/sos", Map.of(
            "latitude", 12.9717,
            "longitude", 77.5947,
            "disasterType", "fire",
            "description", "QA duplicate report, isolated database",
            "source", "app",
            "deviceId", "qa-device-two"
        ), citizenTwoToken, HttpStatus.OK);
        assertEquals(true, duplicate.get("duplicate"));
        assertEquals(2, mongoTemplate.findById(incidentId, Incident.class).getReportCount());
        assertEquals(HttpStatus.OK, get("/api/incident/" + incidentId, citizenTwoToken).status());

        Map<String, Object> citizenIncidents = get("/api/incident/mine", citizenTwoToken).body();
        assertNotNull(citizenIncidents);
        assertEquals(1, list(citizenIncidents.get("data")).size());
        assertEquals(HttpStatus.FORBIDDEN, get("/api/resources", citizenOneToken).status());

        request(HttpMethod.PATCH, "/api/incident/" + incidentId + "/assign",
            Map.of("authorityId", authorityId), authorityToken, HttpStatus.OK);
        Map<String, Object> statusResponse = request(HttpMethod.PATCH,
            "/api/incident/" + incidentId + "/status",
            Map.of("status", "responding", "authorityNote", "QA response started"),
            authorityToken, HttpStatus.OK);
        assertEquals("responding", data(statusResponse).get("status"));

        Map<String, Object> historyResponse =
            get("/api/incident/" + incidentId + "/history", citizenTwoToken).body();
        assertNotNull(historyResponse);
        assertTrue(list(historyResponse.get("data")).size() >= 3);
        Map<String, Object> timelineResponse =
            get("/api/timeline/" + incidentId, citizenTwoToken).body();
        assertNotNull(timelineResponse);
        assertTrue(list(timelineResponse.get("data")).size() >= 2);

        Map<String, Object> notifications = get("/api/notifications", citizenTwoToken).body();
        assertNotNull(notifications);
        List<?> notificationList = list(notifications.get("data"));
        assertFalse(notificationList.isEmpty());
        Map<?, ?> firstNotification = (Map<?, ?>) notificationList.get(0);
        Object notificationIdValue = firstNotification.containsKey("_id")
            ? firstNotification.get("_id") : firstNotification.get("id");
        String notificationId = String.valueOf(notificationIdValue);
        request(HttpMethod.PATCH, "/api/notifications/" + notificationId + "/read",
            null, citizenTwoToken, HttpStatus.OK);

        Map<String, Object> languageUpdate = request(HttpMethod.PATCH, "/api/auth/me/language",
            Map.of("language", "kn"), citizenTwoToken, HttpStatus.OK);
        assertEquals("kn", ((Map<?, ?>) languageUpdate.get("user")).get("language"));

        Map<String, Object> availability = request(HttpMethod.PATCH,
            "/api/auth/users/" + authorityId + "/availability",
            Map.of("available", false), adminToken, HttpStatus.OK);
        assertEquals(false, data(availability).get("availability"));

        request(HttpMethod.PATCH, "/api/incident/" + incidentId + "/status",
            Map.of("status", "resolved", "authorityNote", "QA incident resolved"),
            authorityToken, HttpStatus.OK);
        Map<String, Object> followUpSos = request(HttpMethod.POST, "/api/incident/sos", Map.of(
            "latitude", 12.9716,
            "longitude", 77.5946,
            "disasterType", "fire",
            "description", "QA follow-up after resolved incident",
            "source", "app",
            "deviceId", "qa-device-follow-up"
        ), citizenOneToken, HttpStatus.CREATED);
        assertEquals(false, followUpSos.get("duplicate"));
        assertFalse(id(data(followUpSos)).equals(incidentId));
        assertEquals(HttpStatus.UNAUTHORIZED, get("/api/incident", null).status());
    }

    @Test
    void persistsValidatedStructuredAiAnalysisInMongo() {
        Incident incident = new Incident();
        incident.setIncidentId("AERIS-QA-" + UUID.randomUUID());
        incident.setDisasterType("other");
        incident.setDescription("Citizen report remains unchanged");
        incident.setAiAnalysisStatus("COMPLETED");
        incident.setAiAnalysis(new AiAnalysis(
            "flood",
            "high",
            "Rising water is affecting homes.",
            "Flood water is rising near homes.",
            new PriorityRecommendation("URGENT", "Prompt assessment is recommended."),
            List.of("Rescue team"),
            List.of("Verify water level"),
            true,
            "COMPLETED",
            true
        ));

        Incident saved = incidentRepository.save(incident);
        Incident loaded = incidentRepository.findById(saved.getId()).orElseThrow();

        assertEquals("other", loaded.getDisasterType());
        assertEquals("Citizen report remains unchanged", loaded.getDescription());
        assertEquals("flood", loaded.getAiAnalysis().disasterType());
        assertEquals("high", loaded.getAiAnalysis().severity());
        assertEquals("URGENT", loaded.getAiAnalysis().priorityRecommendation().level());
        assertEquals(List.of("Rescue team"), loaded.getAiAnalysis().recommendedResources());
        assertTrue(loaded.getAiAnalysis().requiresHumanReview());
    }

    private Map<String, Object> login(String email, String password) throws Exception {
        Map<String, Object> response = request(HttpMethod.POST, "/api/auth/login",
            Map.of("email", email, "password", password), null, HttpStatus.OK);
        return response;
    }

    private ApiResponse get(String path, String token) throws Exception {
        return requestEntity(HttpMethod.GET, path, null, token);
    }

    private Map<String, Object> request(
        HttpMethod method, String path, Map<String, Object> body, String token, HttpStatus expectedStatus
    ) throws Exception {
        ApiResponse response = requestEntity(method, path, body, token);
        assertEquals(expectedStatus, response.status(), method + " " + path + " response: " + response.body());
        return response.body();
    }

    private ApiResponse requestEntity(
        HttpMethod method, String path, Map<String, Object> body, String token
    ) throws Exception {
        HttpRequest.Builder request = HttpRequest.newBuilder()
            .uri(URI.create("http://localhost:" + port + path))
            .header("Accept", "application/json");
        if (body != null) request.header("Content-Type", "application/json");
        if (token != null) request.header("Authorization", "Bearer " + token);
        HttpRequest.BodyPublisher bodyPublisher = body == null
            ? HttpRequest.BodyPublishers.noBody()
            : HttpRequest.BodyPublishers.ofString(objectMapper.writeValueAsString(body));
        HttpResponse<String> response = http.send(
            request.method(method.name(), bodyPublisher).build(),
            HttpResponse.BodyHandlers.ofString());
        Map<String, Object> responseBody = response.body().isBlank()
            ? Map.of()
            : objectMapper.readValue(response.body(), new TypeReference<>() {});
        return new ApiResponse(HttpStatus.valueOf(response.statusCode()), responseBody);
    }

    private record ApiResponse(HttpStatus status, Map<String, Object> body) {}

    @SuppressWarnings("unchecked")
    private static Map<String, Object> data(Map<String, Object> response) {
        assertNotNull(response);
        return (Map<String, Object>) response.get("data");
    }

    private static String id(Map<String, Object> object) {
        Object value = object.get("_id") == null ? object.get("id") : object.get("_id");
        assertNotNull(value);
        return value.toString();
    }

    private static List<?> list(Object value) {
        assertTrue(value instanceof List<?>);
        return (List<?>) value;
    }
}
