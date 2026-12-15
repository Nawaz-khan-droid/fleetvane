package com.fleetvane.routing.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fleetvane.routing.dto.RouteCorridorResponse;
import com.fleetvane.routing.dto.RouteCorridorResponse.TrafficIntervalDto;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class RoadRouteService {

    private static final Logger log = LoggerFactory.getLogger(RoadRouteService.class);
    private static final String GOOGLE_ROUTES_URL = "https://routes.googleapis.com/directions/v2:computeRoutes";
    private static final int MAX_CACHE_ENTRIES = 256;

    private final ObjectMapper objectMapper;
    private final HttpClient httpClient;
    private final String osrmBaseUrl;
    private final String googleApiKey;
    private final long cacheTtlMinutes;
    private final ConcurrentHashMap<String, CacheEntry> cache = new ConcurrentHashMap<>();

    private record CacheEntry(RouteCorridorResponse response, Instant expiresAt) {}

    @Autowired
    public RoadRouteService(
            ObjectMapper objectMapper,
            @Value("${routing.osrm.base-url:https://router.project-osrm.org}") String osrmBaseUrl,
            @Value("${routing.google.api-key:}") String googleApiKey,
            @Value("${routing.google.cache-ttl-minutes:10}") long cacheTtlMinutes) {
        this(
                objectMapper,
                HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(6)).build(),
                osrmBaseUrl,
                googleApiKey,
                cacheTtlMinutes
        );
    }

    RoadRouteService(ObjectMapper objectMapper,
                     HttpClient httpClient,
                     String osrmBaseUrl,
                     String googleApiKey,
                     long cacheTtlMinutes) {
        this.objectMapper = objectMapper;
        this.httpClient = httpClient;
        this.osrmBaseUrl = (osrmBaseUrl == null || osrmBaseUrl.isBlank())
                ? "https://router.project-osrm.org"
                : osrmBaseUrl.replaceAll("/+$", "");
        this.googleApiKey = googleApiKey != null ? googleApiKey.trim() : "";
        this.cacheTtlMinutes = Math.max(cacheTtlMinutes, 1);
    }

    public RouteCorridorResponse getRouteCorridor(
            double pickupLat,
            double pickupLon,
            double deliveryLat,
            double deliveryLon,
            boolean preferTraffic) {

        String cacheKey = String.format(Locale.US, "%.5f,%.5f->%.5f,%.5f|traffic=%s",
                pickupLat, pickupLon, deliveryLat, deliveryLon, preferTraffic);

        CacheEntry cached = cache.get(cacheKey);
        if (cached != null && cached.expiresAt().isAfter(Instant.now())) {
            return cached.response();
        }

        RouteCorridorResponse resolved = null;
        if (preferTraffic && hasUsableGoogleKey()) {
            resolved = tryGoogleRoutes(pickupLat, pickupLon, deliveryLat, deliveryLon);
        }
        if (resolved == null) {
            resolved = fetchOsrmFallback(pickupLat, pickupLon, deliveryLat, deliveryLon);
        }

        Instant now = Instant.now();
        if (cache.size() >= MAX_CACHE_ENTRIES) {
            cache.entrySet().removeIf(entry -> !entry.getValue().expiresAt().isAfter(now));
            if (cache.size() >= MAX_CACHE_ENTRIES) {
                cache.clear();
            }
        }
        cache.put(cacheKey, new CacheEntry(resolved, now.plus(Duration.ofMinutes(cacheTtlMinutes))));
        return resolved;
    }

    private boolean hasUsableGoogleKey() {
        return !googleApiKey.isBlank()
                && !googleApiKey.startsWith("your_")
                && !"ci-placeholder-key".equals(googleApiKey);
    }

    private RouteCorridorResponse tryGoogleRoutes(double pickupLat, double pickupLon, double deliveryLat, double deliveryLon) {
        try {
            Map<String, Object> payload = Map.of(
                    "origin", Map.of("location", Map.of("latLng", Map.of("latitude", pickupLat, "longitude", pickupLon))),
                    "destination", Map.of("location", Map.of("latLng", Map.of("latitude", deliveryLat, "longitude", deliveryLon))),
                    "travelMode", "DRIVE",
                    "routingPreference", "TRAFFIC_AWARE_OPTIMAL",
                    "polylineQuality", "HIGH_QUALITY",
                    "extraComputations", List.of("TRAFFIC_ON_POLYLINE")
            );
            String jsonBody = objectMapper.writeValueAsString(payload);

            HttpRequest req = HttpRequest.newBuilder()
                    .uri(URI.create(GOOGLE_ROUTES_URL))
                    .timeout(Duration.ofSeconds(8))
                    .header("Content-Type", "application/json")
                    .header("X-Goog-Api-Key", googleApiKey)
                    .header("X-Goog-FieldMask", "routes.duration,routes.distanceMeters,routes.polyline.encodedPolyline,routes.travelAdvisory.speedReadingIntervals")
                    .POST(HttpRequest.BodyPublishers.ofString(jsonBody))
                    .build();

            HttpResponse<String> res = httpClient.send(req, HttpResponse.BodyHandlers.ofString());
            if (res.statusCode() < 200 || res.statusCode() >= 300) {
                log.warn("Google Routes API failed with HTTP {}: {} — falling back to OSRM", res.statusCode(), res.body());
                return null;
            }

            JsonNode root = objectMapper.readTree(res.body());
            JsonNode route = root.path("routes").path(0);
            String encodedPolyline = route.path("polyline").path("encodedPolyline").asText("");
            if (encodedPolyline.isBlank()) {
                log.warn("Google Routes API returned empty polyline — falling back to OSRM");
                return null;
            }

            List<TrafficIntervalDto> intervals = new ArrayList<>();
            JsonNode intervalsNode = route.path("travelAdvisory").path("speedReadingIntervals");
            if (intervalsNode.isArray()) {
                for (JsonNode item : intervalsNode) {
                    int startIdx = item.has("startPolylinePointIndex") ? item.path("startPolylinePointIndex").asInt(0) : 0;
                    int endIdx = item.path("endPolylinePointIndex").asInt(0);
                    String speed = item.path("speed").asText("NORMAL");
                    if (endIdx > startIdx) {
                        intervals.add(new TrafficIntervalDto(startIdx, endIdx, speed));
                    }
                }
            }

            String duration = route.has("duration") ? route.path("duration").asText(null) : null;
            Long distanceMeters = route.has("distanceMeters") ? route.path("distanceMeters").asLong() : null;

            return new RouteCorridorResponse(
                    encodedPolyline,
                    intervals,
                    "GOOGLE_TRAFFIC",
                    duration,
                    distanceMeters
            );
        } catch (Exception ex) {
            log.warn("Google Routes API request failed ({}) — falling back to OSRM", ex.getMessage());
            return null;
        }
    }

    private RouteCorridorResponse fetchOsrmFallback(double pickupLat, double pickupLon, double deliveryLat, double deliveryLon) {
        try {
            String url = String.format(Locale.US,
                    "%s/route/v1/driving/%.6f,%.6f;%.6f,%.6f?overview=full&geometries=polyline",
                    osrmBaseUrl, pickupLon, pickupLat, deliveryLon, deliveryLat);

            HttpRequest req = HttpRequest.newBuilder()
                    .uri(URI.create(url))
                    .timeout(Duration.ofSeconds(10))
                    .GET()
                    .build();

            HttpResponse<String> res = httpClient.send(req, HttpResponse.BodyHandlers.ofString());
            if (res.statusCode() >= 200 && res.statusCode() < 300) {
                JsonNode root = objectMapper.readTree(res.body());
                if ("Ok".equalsIgnoreCase(root.path("code").asText())) {
                    JsonNode route = root.path("routes").path(0);
                    String geometry = route.path("geometry").asText("");
                    if (!geometry.isBlank()) {
                        String duration = route.has("duration")
                                ? Math.round(route.path("duration").asDouble()) + "s"
                                : null;
                        Long distanceMeters = route.has("distance")
                                ? Math.round(route.path("distance").asDouble())
                                : null;
                        return new RouteCorridorResponse(geometry, List.of(), "OSRM_FALLBACK", duration, distanceMeters);
                    }
                }
            } else {
                log.warn("OSRM fallback returned HTTP {}: {}", res.statusCode(), res.body());
            }
        } catch (Exception ex) {
            log.warn("OSRM fallback failed ({}), returning direct polyline", ex.getMessage());
        }

        String direct = encodePolyline(List.of(
                new double[]{pickupLat, pickupLon},
                new double[]{deliveryLat, deliveryLon}
        ));
        return new RouteCorridorResponse(direct, List.of(), "OSRM_FALLBACK", null, null);
    }

    static String encodePolyline(List<double[]> points) {
        StringBuilder sb = new StringBuilder();
        long prevLat = 0;
        long prevLng = 0;
        for (double[] pt : points) {
            long lat = Math.round(pt[0] * 1e5);
            long lng = Math.round(pt[1] * 1e5);
            encodeSigned(lat - prevLat, sb);
            encodeSigned(lng - prevLng, sb);
            prevLat = lat;
            prevLng = lng;
        }
        return sb.toString();
    }

    private static void encodeSigned(long v, StringBuilder sb) {
        long val = v < 0 ? ~(v << 1) : (v << 1);
        while (val >= 0x20) {
            sb.append((char) ((0x20 | (val & 0x1f)) + 63));
            val >>= 5;
        }
        sb.append((char) (val + 63));
    }
}
