package com.fleetvane.routing.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fleetvane.routing.dto.RouteCorridorResponse;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class RoadRouteServiceTest {

    @Test
    @DisplayName("Falls back to OSRM and caches response for 10 minutes when Google Routes returns 403")
    @SuppressWarnings("unchecked")
    void fallsBackToOsrmOnGoogleFailureAndCaches() throws Exception {
        HttpClient httpClient = mock(HttpClient.class);
        HttpResponse<String> google403 = mock(HttpResponse.class);
        when(google403.statusCode()).thenReturn(403);
        when(google403.body()).thenReturn("{\"error\":{\"message\":\"Billing not enabled\"}}");

        HttpResponse<String> osrmOk = mock(HttpResponse.class);
        when(osrmOk.statusCode()).thenReturn(200);
        when(osrmOk.body()).thenReturn("{\"code\":\"Ok\",\"routes\":[{\"geometry\":\"_p~iF~ps|U_ulLnnqC\",\"duration\":1240.4,\"distance\":15200.2}]}");

        when(httpClient.send(any(HttpRequest.class), any(HttpResponse.BodyHandler.class)))
                .thenReturn(google403)
                .thenReturn(osrmOk);

        RoadRouteService service = new RoadRouteService(new ObjectMapper(), httpClient, "https://router.project-osrm.org", "AIzaFakeKey123", 10);

        RouteCorridorResponse first = service.getRouteCorridor(19.0760, 72.8777, 19.2183, 72.9781, true);
        assertEquals("OSRM_FALLBACK", first.source());
        assertEquals("_p~iF~ps|U_ulLnnqC", first.encodedPolyline());
        assertTrue(first.trafficIntervals().isEmpty());

        // Second call within 10m TTL hits cache with zero extra HTTP calls
        RouteCorridorResponse second = service.getRouteCorridor(19.0760, 72.8777, 19.2183, 72.9781, true);
        assertEquals(first, second);
        verify(httpClient, times(2)).send(any(HttpRequest.class), any(HttpResponse.BodyHandler.class));
    }

    @Test
    @DisplayName("Parses Google Routes TRAFFIC_ON_POLYLINE intervals with default startPolylinePointIndex=0")
    @SuppressWarnings("unchecked")
    void parsesGoogleTrafficIntervals() throws Exception {
        HttpClient httpClient = mock(HttpClient.class);
        HttpResponse<String> googleOk = mock(HttpResponse.class);
        when(googleOk.statusCode()).thenReturn(200);
        when(googleOk.body()).thenReturn("""
                {
                  "routes": [{
                    "duration": "900s",
                    "distanceMeters": 12450,
                    "polyline": { "encodedPolyline": "_p~iF~ps|U_ulLnnqC_mqNvxq`@" },
                    "travelAdvisory": {
                      "speedReadingIntervals": [
                        { "endPolylinePointIndex": 1, "speed": "NORMAL" },
                        { "startPolylinePointIndex": 1, "endPolylinePointIndex": 2, "speed": "TRAFFIC_JAM" }
                      ]
                    }
                  }]
                }
                """);

        when(httpClient.send(any(HttpRequest.class), any(HttpResponse.BodyHandler.class))).thenReturn(googleOk);

        RoadRouteService service = new RoadRouteService(new ObjectMapper(), httpClient, "https://router.project-osrm.org", "AIzaFakeKey123", 10);
        RouteCorridorResponse res = service.getRouteCorridor(19.07, 72.87, 19.21, 72.97, true);

        assertEquals("GOOGLE_TRAFFIC", res.source());
        assertEquals(2, res.trafficIntervals().size());
        assertEquals(0, res.trafficIntervals().get(0).startPolylinePointIndex());
        assertEquals("TRAFFIC_JAM", res.trafficIntervals().get(1).speed());
    }
}
