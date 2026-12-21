package com.aeris.integration;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.aeris.model.AiAnalysis;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;
import java.io.IOException;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.Map;
import java.util.concurrent.atomic.AtomicReference;
import org.junit.jupiter.api.Test;

class OllamaAiServiceTest {
    private static final String VALID_ANALYSIS = """
        {
          "disasterType":"flood",
          "severity":"high",
          "descriptionAnalysis":"Rising water is affecting homes and two people report breathing difficulty.",
          "summary":"Flooding is worsening near homes; two people report breathing difficulty.",
          "priorityRecommendation":{"level":"URGENT","rationale":"Rising water and breathing difficulty require prompt human assessment."},
          "recommendedResources":["Rescue team","Ambulance"],
          "suggestedActions":["Verify location and current water level","Request an immediate welfare check"]
        }
        """;

    private final ObjectMapper objectMapper = new ObjectMapper();

    @Test
    void parsesStructuredAnalysisAndUsesConfiguredModel() throws Exception {
        AtomicReference<JsonNode> requestBody = new AtomicReference<>();
        try (Fixture fixture = respond(200, VALID_ANALYSIS, Duration.ZERO, requestBody)) {
            AiAnalysis result = service(fixture.url(), Duration.ofSeconds(2))
                .analyze("Synthetic test report: river water is rising around homes.");

            assertTrue(result.available());
            assertEquals("COMPLETED", result.status());
            assertEquals("flood", result.disasterType());
            assertEquals("high", result.severity());
            assertEquals("URGENT", result.priorityRecommendation().level());
            assertEquals(80, result.priorityScore());
            assertEquals(2, result.recommendedResources().size());
            assertEquals(2, result.suggestedActions().size());
            assertTrue(result.requiresHumanReview());
            assertEquals("configured-test-model", requestBody.get().path("model").asText());
            assertTrue(requestBody.get().path("format").path("properties").has("suggestedActions"));
        }
    }

    @Test
    void returnsUnavailableForInvalidModelJson() throws Exception {
        String invalid = VALID_ANALYSIS.replace("\"severity\":\"high\"", "\"severity\":\"extreme\"");
        try (Fixture fixture = respond(200, invalid, Duration.ZERO, new AtomicReference<>())) {
            AiAnalysis result = service(fixture.url(), Duration.ofSeconds(2)).analyze("Incident description");

            assertFalse(result.available());
            assertEquals("UNAVAILABLE", result.status());
            assertTrue(result.recommendedResources().isEmpty());
            assertNull(result.summary());
        }
    }

    @Test
    void returnsUnavailableWhenOllamaRejectsTheRequest() throws Exception {
        try (Fixture fixture = respond(503, "{}", Duration.ZERO, new AtomicReference<>())) {
            AiAnalysis result = service(fixture.url(), Duration.ofSeconds(2)).analyze("Incident description");

            assertFalse(result.available());
            assertEquals("UNAVAILABLE", result.status());
        }
    }

    @Test
    void returnsUnavailableWhenOllamaTimesOut() throws Exception {
        try (Fixture fixture = respond(200, VALID_ANALYSIS, Duration.ofMillis(500), new AtomicReference<>())) {
            AiAnalysis result = service(fixture.url(), Duration.ofMillis(80)).analyze("Incident description");

            assertFalse(result.available());
            assertEquals("UNAVAILABLE", result.status());
        }
    }

    private OllamaAiService service(String baseUrl, Duration readTimeout) {
        return new OllamaAiService(
            baseUrl, "configured-test-model", objectMapper,
            Duration.ofSeconds(1), readTimeout);
    }

    private Fixture respond(
        int status, String analysis, Duration delay, AtomicReference<JsonNode> requestBody
    ) throws IOException {
        HttpServer server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        server.createContext("/api/chat", exchange ->
            handle(exchange, status, analysis, delay, requestBody));
        server.start();
        return new Fixture(server);
    }

    private void handle(
        HttpExchange exchange, int status, String analysis,
        Duration delay, AtomicReference<JsonNode> requestBody
    ) throws IOException {
        try (exchange) {
            requestBody.set(objectMapper.readTree(exchange.getRequestBody()));
            if (!delay.isZero()) {
                try {
                    Thread.sleep(delay.toMillis());
                } catch (InterruptedException exception) {
                    Thread.currentThread().interrupt();
                    return;
                }
            }
            byte[] body = objectMapper.writeValueAsBytes(Map.of(
                "message", Map.of("content", analysis)));
            try {
                exchange.getResponseHeaders().set("Content-Type", "application/json");
                exchange.sendResponseHeaders(status, body.length);
                exchange.getResponseBody().write(body);
            } catch (IOException ignored) {
                // A timed-out client may close the connection before the test response is written.
            }
        }
    }

    private static final class Fixture implements AutoCloseable {
        private final HttpServer server;

        Fixture(HttpServer server) {
            this.server = server;
        }

        String url() {
            return "http://127.0.0.1:" + server.getAddress().getPort();
        }

        @Override
        public void close() {
            server.stop(0);
        }
    }
}
