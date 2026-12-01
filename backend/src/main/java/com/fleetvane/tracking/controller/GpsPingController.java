package com.fleetvane.tracking.controller;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fleetvane.tracking.service.GpsPingService;
import jakarta.servlet.http.HttpServletRequest;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestMethod;
import org.springframework.web.bind.annotation.RestController;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.Map;

/**
 * Dual-format Traccar Client GPS ingestion endpoint.
 * Supports:
 *  - Format A (GET/POST query or form params): id, lat, lon, speed, accuracy, bearing/heading
 *  - Format B (Modern Traccar Client v9/v10+ JSON POST body):
 *    { "device_id": "16475675", "location": { "coords": { "latitude": 19.21, "longitude": 73.16, "speed": 0, "accuracy": 12.5 } } }
 * Never throws 400 Bad Request on unexpected payloads; always returns HTTP 200 OK.
 */
@RestController
@RequestMapping("/api/gps")
public class GpsPingController {

    private static final Logger log = LoggerFactory.getLogger(GpsPingController.class);

    private final GpsPingService gpsPingService;
    private final ObjectMapper objectMapper;

    public GpsPingController(GpsPingService gpsPingService, ObjectMapper objectMapper) {
        this.gpsPingService = gpsPingService;
        this.objectMapper = objectMapper;
    }

    @RequestMapping(value = {"/ping", "/ping/"}, method = {RequestMethod.GET, RequestMethod.POST})
    public ResponseEntity<Map<String, Object>> receivePing(HttpServletRequest request) {
        try {
            GpsPingService.PingPayload payload = parsePayload(request);
            boolean updated = gpsPingService.processPing(payload);
            return ResponseEntity.ok(Map.of("status", "ok", "accepted", updated));
        } catch (Exception ex) {
            log.warn("Non-fatal error while parsing /api/gps/ping payload: {}", ex.getMessage());
            return ResponseEntity.ok(Map.of("status", "ok", "accepted", false));
        }
    }

    private GpsPingService.PingPayload parsePayload(HttpServletRequest request) {
        // 1. Format A: Query string or application/x-www-form-urlencoded parameters
        String id = firstNonBlank(
                request.getParameter("id"),
                request.getParameter("device_id"),
                request.getParameter("deviceId")
        );
        Double lat = parseDouble(firstNonBlank(request.getParameter("lat"), request.getParameter("latitude")));
        Double lon = parseDouble(firstNonBlank(request.getParameter("lon"), request.getParameter("lng"), request.getParameter("longitude")));
        Double speed = parseDouble(request.getParameter("speed"));
        Double accuracy = parseDouble(request.getParameter("accuracy"));
        Double heading = parseDouble(firstNonBlank(request.getParameter("bearing"), request.getParameter("heading")));

        // 2. Format B: JSON body (e.g. Traccar Client v9/v10+ JSON payload)
        if ("POST".equalsIgnoreCase(request.getMethod())) {
            String rawBody = readBodySafely(request);
            if (rawBody != null && !rawBody.isBlank() && rawBody.trim().startsWith("{")) {
                try {
                    JsonNode root = objectMapper.readTree(rawBody);
                    if (id == null) {
                        id = firstNonBlank(
                                text(root, "device_id"),
                                text(root, "deviceId"),
                                text(root, "id")
                        );
                    }
                    JsonNode locationNode = root.path("location");
                    JsonNode coordsNode = locationNode.has("coords") ? locationNode.path("coords") : locationNode;

                    if (lat == null) {
                        lat = firstDouble(
                                number(coordsNode, "latitude"),
                                number(coordsNode, "lat"),
                                number(root, "latitude"),
                                number(root, "lat")
                        );
                    }
                    if (lon == null) {
                        lon = firstDouble(
                                number(coordsNode, "longitude"),
                                number(coordsNode, "lon"),
                                number(coordsNode, "lng"),
                                number(root, "longitude"),
                                number(root, "lon"),
                                number(root, "lng")
                        );
                    }
                    if (speed == null) {
                        speed = firstDouble(number(coordsNode, "speed"), number(root, "speed"));
                    }
                    if (accuracy == null) {
                        accuracy = firstDouble(number(coordsNode, "accuracy"), number(root, "accuracy"));
                    }
                    if (heading == null) {
                        heading = firstDouble(
                                number(coordsNode, "heading"),
                                number(coordsNode, "bearing"),
                                number(root, "heading"),
                                number(root, "bearing")
                        );
                    }
                } catch (Exception ex) {
                    log.debug("Failed to parse JSON body on /api/gps/ping: {}", ex.getMessage());
                }
            }
        }

        return new GpsPingService.PingPayload(id, lat, lon, speed, accuracy, heading);
    }

    private String readBodySafely(HttpServletRequest request) {
        try {
            byte[] bytes = request.getInputStream().readAllBytes();
            return new String(bytes, StandardCharsets.UTF_8);
        } catch (IOException ex) {
            return null;
        }
    }

    private static String text(JsonNode node, String field) {
        if (node == null || node.isMissingNode() || node.isNull()) return null;
        JsonNode val = node.get(field);
        if (val == null || val.isNull()) return null;
        String s = val.asText();
        return s.isBlank() ? null : s.trim();
    }

    private static Double number(JsonNode node, String field) {
        if (node == null || node.isMissingNode() || node.isNull()) return null;
        JsonNode val = node.get(field);
        if (val == null || val.isNull()) return null;
        if (val.isNumber()) return val.doubleValue();
        if (val.isTextual()) return parseDouble(val.asText());
        return null;
    }

    private static Double parseDouble(String raw) {
        if (raw == null || raw.isBlank()) return null;
        try {
            double v = Double.parseDouble(raw.trim());
            return Double.isFinite(v) ? v : null;
        } catch (NumberFormatException ex) {
            return null;
        }
    }

    private static String firstNonBlank(String... values) {
        for (String v : values) {
            if (v != null && !v.isBlank()) return v.trim();
        }
        return null;
    }

    private static Double firstDouble(Double... values) {
        for (Double v : values) {
            if (v != null) return v;
        }
        return null;
    }
}
