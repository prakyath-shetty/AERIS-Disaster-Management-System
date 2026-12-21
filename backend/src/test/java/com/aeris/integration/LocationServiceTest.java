package com.aeris.integration;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;

import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.ArrayList;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;
import org.springframework.web.util.UriComponentsBuilder;

class LocationServiceTest {
    private final ObjectMapper objectMapper = new ObjectMapper();
    private RestClient.Builder restClientBuilder;
    private MockRestServiceServer server;

    @BeforeEach
    void setUp() {
        restClientBuilder = RestClient.builder();
        server = MockRestServiceServer.bindTo(restClientBuilder).build();
    }

    @Test
    void computesSurfaceDistanceBetweenNearbyCoordinates() {
        double distance = LocationService.haversineKm(0, 0, 0, 1);
        assertEquals(111.2, distance, 0.2);
    }

    @Test
    void parsesReverseGeocodingJsonWithConfiguredMapper() {
        server.expect(requestTo(org.hamcrest.Matchers.containsString(
                "https://nominatim.openstreetmap.org/reverse")))
            .andRespond(withSuccess(
                "{\"display_name\":\"Bengaluru, Karnataka\"}", MediaType.APPLICATION_JSON));
        LocationService locationService = new LocationService(
            "", "AERIS integration test", objectMapper, restClientBuilder.build());

        LocationService.ReverseGeocodeResult result = locationService.reverseGeocode(12.0, 77.0);

        assertTrue(result.available());
        assertEquals("Bengaluru, Karnataka", result.locationName());
        server.verify();
    }

    @Test
    void parsesNearbyResourceJsonWithConfiguredMapper() {
        List<String> categories = new ArrayList<>();
        List<String> limits = new ArrayList<>();
        for (int index = 0; index < 4; index++) {
            server.expect(request -> {
                assertTrue(request.getURI().toString().startsWith("https://api.geoapify.com/v2/places"));
                var query = UriComponentsBuilder.fromUri(request.getURI()).build().getQueryParams();
                categories.add(query.getFirst("categories"));
                limits.add(query.getFirst("limit"));
            })
                .andRespond(withSuccess(
                    "{\"features\":["
                        + "{\"properties\":{\"name\":\"Nearest Test Resource\","
                        + "\"lat\":12.001,\"lon\":77.001}},"
                        + "{\"properties\":{\"name\":\"Farther Test Resource\","
                        + "\"lat\":12.02,\"lon\":77.02}},"
                        + "{\"properties\":{\"name\":\"Resource Without Coordinates\"}}]}",
                    MediaType.APPLICATION_JSON));
        }
        LocationService locationService = new LocationService(
            "test-key", "AERIS integration test", objectMapper, restClientBuilder.build());

        LocationService.NearbyResourcesResult result =
            locationService.findNearbyResources(12.0, 77.0);

        assertTrue(result.available());
        assertEquals(8, result.resources().size());
        assertEquals("Nearest Test Resource", result.resources().get(0).get("name"));
        assertEquals(2L, result.resources().stream()
            .filter(resource -> "shelter".equals(resource.get("type"))).count());
        assertEquals(List.of("5", "5", "5", "5"), limits);
        assertTrue(categories.contains("service.social_facility.shelter"));
        server.verify();
    }
}
