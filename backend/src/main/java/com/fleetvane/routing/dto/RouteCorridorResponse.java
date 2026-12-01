package com.fleetvane.routing.dto;

import java.util.List;

public record RouteCorridorResponse(
        String encodedPolyline,
        List<TrafficIntervalDto> trafficIntervals,
        String source,
        String duration,
        Long distanceMeters
) {
    public record TrafficIntervalDto(
            int startPolylinePointIndex,
            int endPolylinePointIndex,
            String speed
    ) {}
}
