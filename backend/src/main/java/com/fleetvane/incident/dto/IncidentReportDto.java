package com.fleetvane.incident.dto;

import java.time.Instant;

public record IncidentReportDto(
    Long id,
    String type,
    String description,
    Double lat,
    Double lng,
    Long driverId,
    String driverName,
    String driverEmail,
    Long shipmentId,
    Long companyId,
    Instant createdAt
) {
    public IncidentReportDto(
            Long id,
            String type,
            String description,
            Double lat,
            Double lng,
            Long driverId,
            Long shipmentId,
            Instant createdAt) {
        this(id, type, description, lat, lng, driverId, null, null, shipmentId, null, createdAt);
    }
}
