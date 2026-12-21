package com.aeris.integration;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

@Service
public class LocationService {
    private static final Logger log = LoggerFactory.getLogger(LocationService.class);
    private final RestClient restClient;
    private final String geoapifyKey;
    private final String userAgent;
    private final ObjectMapper objectMapper;

    @Autowired
    public LocationService(
        @Value("${aeris.geoapify.api-key:}") String geoapifyKey,
        @Value("${aeris.nominatim.user-agent}") String userAgent,
        ObjectMapper objectMapper
    ) {
        this(geoapifyKey, userAgent, objectMapper, createRestClient());
    }

    LocationService(
        String geoapifyKey, String userAgent, ObjectMapper objectMapper, RestClient restClient
    ) {
        this.geoapifyKey = geoapifyKey;
        this.userAgent = userAgent;
        this.objectMapper = objectMapper;
        this.restClient = restClient;
    }

    private static RestClient createRestClient() {
        SimpleClientHttpRequestFactory requestFactory = new SimpleClientHttpRequestFactory();
        requestFactory.setConnectTimeout(java.time.Duration.ofSeconds(3));
        requestFactory.setReadTimeout(java.time.Duration.ofSeconds(5));
        return RestClient.builder().requestFactory(requestFactory).build();
    }

    public ReverseGeocodeResult reverseGeocode(double latitude, double longitude) {
        try {
            String responseBody = restClient.get()
                .uri("https://nominatim.openstreetmap.org/reverse?format=json&lat={lat}&lon={lon}", latitude, longitude)
                .header("User-Agent", userAgent)
                .accept(MediaType.APPLICATION_JSON)
                .retrieve()
                .body(String.class);
            JsonNode response = responseBody == null ? null : objectMapper.readTree(responseBody);
            String name = response == null ? null : response.path("display_name").asText(null);
            return new ReverseGeocodeResult(name, name != null, name == null ? "NO_RESULT" : "AVAILABLE");
        } catch (Exception exception) {
            log.warn("Reverse geocoding unavailable ({})", exception.getClass().getSimpleName());
            return new ReverseGeocodeResult(null, false, "SERVICE_UNAVAILABLE");
        }
    }

    public NearbyResourcesResult findNearbyResources(double latitude, double longitude) {
        if (geoapifyKey == null || geoapifyKey.isBlank()) {
            return new NearbyResourcesResult(List.of(), false, "API_KEY_NOT_CONFIGURED");
        }
        List<Map<String, Object>> resources = new ArrayList<>();
        int failures = 0;
        for (Map.Entry<String, String> category : Map.of(
            "hospital", "healthcare.hospital",
            "fire_station", "service.fire_station",
            "police_station", "service.police",
            "shelter", "service.social_facility.shelter").entrySet()) {
            try {
                String uri = "https://api.geoapify.com/v2/places" +
                    "?categories=" + URLEncoder.encode(category.getValue(), StandardCharsets.UTF_8) +
                    "&filter=circle:" + longitude + "," + latitude + ",50000" +
                    "&limit=5&apiKey=" + URLEncoder.encode(geoapifyKey, StandardCharsets.UTF_8);
                String responseBody = restClient.get().uri(uri).retrieve().body(String.class);
                JsonNode response = responseBody == null ? null : objectMapper.readTree(responseBody);
                if (response == null) continue;
                for (JsonNode feature : response.path("features")) {
                    JsonNode properties = feature.path("properties");
                    double resourceLatitude = properties.path("lat").asDouble(Double.NaN);
                    double resourceLongitude = properties.path("lon").asDouble(Double.NaN);
                    if (!Double.isFinite(resourceLatitude) || resourceLatitude < -90 || resourceLatitude > 90
                        || !Double.isFinite(resourceLongitude) || resourceLongitude < -180
                        || resourceLongitude > 180) continue;
                    Map<String, Object> resource = new LinkedHashMap<>();
                    resource.put("name", properties.path("name").asText("Unknown Resource"));
                    resource.put("type", category.getKey());
                    resource.put("latitude", resourceLatitude);
                    resource.put("longitude", resourceLongitude);
                    resource.put("distanceKm", haversineKm(latitude, longitude,
                        resourceLatitude, resourceLongitude));
                    resources.add(resource);
                }
            } catch (Exception exception) {
                failures++;
                log.warn("Nearby {} lookup unavailable ({})",
                    category.getKey(), exception.getClass().getSimpleName());
            }
        }
        if (failures == 4) return new NearbyResourcesResult(List.of(), false, "SERVICE_UNAVAILABLE");
        resources.sort(Comparator.comparingDouble(resource ->
            ((Number) resource.get("distanceKm")).doubleValue()));
        return new NearbyResourcesResult(resources, failures == 0,
            failures == 0 ? "AVAILABLE" : "PARTIAL_RESULTS");
    }

    public record ReverseGeocodeResult(String locationName, boolean available, String status) {}
    public record NearbyResourcesResult(List<Map<String, Object>> resources, boolean available, String status) {}

    public static double haversineKm(double lat1, double lon1, double lat2, double lon2) {
        double earthRadiusKm = 6371.0;
        double dLat = Math.toRadians(lat2 - lat1);
        double dLon = Math.toRadians(lon2 - lon1);
        double a = Math.sin(dLat / 2) * Math.sin(dLat / 2)
            + Math.cos(Math.toRadians(lat1)) * Math.cos(Math.toRadians(lat2))
            * Math.sin(dLon / 2) * Math.sin(dLon / 2);
        return earthRadiusKm * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    }
}
