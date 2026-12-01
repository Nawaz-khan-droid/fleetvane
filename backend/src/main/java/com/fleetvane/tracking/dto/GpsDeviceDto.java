package com.fleetvane.tracking.dto;

import java.time.Instant;

public record GpsDeviceDto(
    Long id,
    String name,
    String identifier,
    Long driverId,
    String driverName,
    String driverEmail,
    String phone,
    Long vehicleId,
    String vehiclePlate,
    Double lastLatitude,
    Double lastLongitude,
    Double lastSpeed,
    Double lastAccuracy,
    Double lastHeading,
    Instant lastLocationUpdate,
    boolean online,
    Long companyId,
    Instant createdAt,
    Instant updatedAt
) {}
