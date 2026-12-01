package com.fleetvane.tracking.dto;

/**
 * WebSocket broadcast payload for a vehicle or GPS device telemetry ping.
 * Includes both currentShipmentId and activeShipmentId for backward/frontend compatibility,
 * plus companyId and simulated flag for strict tenant and simulation/real separation.
 */
public record VehicleLocationEvent(
    Long vehicleId,
    String plateNumber,
    Double lat,
    Double lng,
    Double heading,
    Double speed,
    String status,
    Long currentShipmentId,
    Long activeShipmentId,
    Long driverId,
    Long deviceId,
    String deviceName,
    Long companyId,
    boolean simulated
) {
    public VehicleLocationEvent(
            Long vehicleId,
            String plateNumber,
            Double lat,
            Double lng,
            Double heading,
            Double speed,
            String status,
            Long currentShipmentId) {
        this(vehicleId, plateNumber, lat, lng, heading, speed, status,
                currentShipmentId, currentShipmentId, null, null, null, null, false);
    }
}
