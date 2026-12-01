package com.fleetvane.admin.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

import java.time.Instant;
import java.util.List;

public final class AdminDtos {

    private AdminDtos() {}

    public record AdminOverviewDto(
            long totalCompanies,
            long totalManagers,
            long totalClients,
            long totalVehicles,
            long totalDrivers,
            long totalConnectedDevices,
            long totalRegisteredDevices
    ) {}

    public record AdminCompanyQuotaDto(
            Long id,
            String name,
            String type,
            String status,
            boolean isDemo,
            long vehicleCount,
            int maxVehicles,
            long driverCount,
            int maxDrivers,
            long deviceCount,
            int maxDevices,
            Instant createdAt
    ) {}

    public record AdminDirectoryEntryDto(
            Long userId,
            String fullName,
            String email,
            String role,
            String status,
            boolean isDemo,
            String phoneNumber,
            Instant createdAt,
            AdminCompanyQuotaDto company
    ) {}

    public record AdminDirectoryPageDto(
            List<AdminDirectoryEntryDto> items,
            long totalElements,
            int totalPages,
            int page,
            int limit
    ) {}

    public record AdminUserSummaryDto(
            Long userId,
            String fullName,
            String email,
            String phoneNumber,
            String status,
            String associationType,
            Instant createdAt
    ) {}

    public record AdminDriverTelemetryDto(
            Long driverId,
            String fullName,
            String email,
            String phoneNumber,
            String status,
            String licenseNumber,
            boolean isAvailable,
            Long vehicleId,
            String vehiclePlate,
            String vehicleModel,
            Long deviceId,
            String deviceName,
            String traccarDeviceId,
            boolean isConnected,
            Instant lastPingAt,
            Double latitude,
            Double longitude,
            Double accuracy
    ) {}

    public record AdminUnassignedDeviceDto(
            Long deviceId,
            String deviceName,
            String traccarDeviceId,
            boolean isConnected,
            Instant lastPingAt,
            Double latitude,
            Double longitude,
            Double accuracy
    ) {}

    public record AdminCompanyDetailsDto(
            AdminCompanyQuotaDto company,
            List<AdminUserSummaryDto> managers,
            List<AdminUserSummaryDto> clients,
            List<AdminDriverTelemetryDto> drivers,
            List<AdminUnassignedDeviceDto> unassignedDevices
    ) {}

    public record UpdateCompanyLimitsRequest(
            @NotNull(message = "maxVehicles is required")
            @Min(value = 0, message = "maxVehicles must be >= 0")
            Integer maxVehicles,

            @NotNull(message = "maxDrivers is required")
            @Min(value = 0, message = "maxDrivers must be >= 0")
            Integer maxDrivers,

            @NotNull(message = "maxDevices is required")
            @Min(value = 0, message = "maxDevices must be >= 0")
            Integer maxDevices
    ) {}
}
