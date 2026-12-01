package com.fleetvane.admin.service;

import com.fleetvane.admin.dto.AdminDtos.*;
import com.fleetvane.auth.entity.User;
import com.fleetvane.auth.repository.UserRepository;
import com.fleetvane.driver.entity.DriverProfile;
import com.fleetvane.driver.repository.DriverProfileRepository;
import com.fleetvane.fleet.entity.Vehicle;
import com.fleetvane.fleet.repository.VehicleRepository;
import com.fleetvane.shared.entity.Company;
import com.fleetvane.shared.exception.BusinessException;
import com.fleetvane.shared.exception.ResourceNotFoundException;
import com.fleetvane.shared.repository.CompanyRepository;
import com.fleetvane.tracking.entity.GpsDevice;
import com.fleetvane.tracking.repository.GpsDeviceRepository;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
public class AdminService {

    private static final long ONLINE_THRESHOLD_MINUTES = 10L;

    private final CompanyRepository companyRepository;
    private final UserRepository userRepository;
    private final VehicleRepository vehicleRepository;
    private final DriverProfileRepository driverProfileRepository;
    private final GpsDeviceRepository gpsDeviceRepository;
    private final JdbcTemplate jdbcTemplate;

    public AdminService(CompanyRepository companyRepository,
                        UserRepository userRepository,
                        VehicleRepository vehicleRepository,
                        DriverProfileRepository driverProfileRepository,
                        GpsDeviceRepository gpsDeviceRepository,
                        JdbcTemplate jdbcTemplate) {
        this.companyRepository = companyRepository;
        this.userRepository = userRepository;
        this.vehicleRepository = vehicleRepository;
        this.driverProfileRepository = driverProfileRepository;
        this.gpsDeviceRepository = gpsDeviceRepository;
        this.jdbcTemplate = jdbcTemplate;
    }

    @Transactional(readOnly = true)
    public AdminOverviewDto getOverview() {
        Instant onlineCutoff = Instant.now().minus(ONLINE_THRESHOLD_MINUTES, ChronoUnit.MINUTES);
        return new AdminOverviewDto(
                companyRepository.count(),
                userRepository.countByRoleIgnoreCase("MANAGER"),
                userRepository.countByRoleIgnoreCase("CLIENT"),
                vehicleRepository.count(),
                userRepository.countByRoleIgnoreCase("DRIVER"),
                gpsDeviceRepository.countByLastLocationUpdateAfter(onlineCutoff),
                gpsDeviceRepository.count()
        );
    }

    @Transactional(readOnly = true)
    public AdminDirectoryPageDto getDirectory(String search, String role, int page, int limit) {
        int safePage = Math.max(page, 0);
        int safeLimit = Math.min(Math.max(limit, 1), 100);

        // Batch-load all companies and per-company resource counts in O(1) queries (no N+1)
        Map<Long, Company> companiesById = companyRepository.findAll().stream()
                .collect(Collectors.toMap(Company::getId, Function.identity(), (a, b) -> a));

        Map<Long, Long> vehicleCounts = queryCompanyCounts("SELECT company_id, COUNT(*) FROM vehicles WHERE company_id IS NOT NULL GROUP BY company_id");
        Map<Long, Long> driverCounts = queryCompanyCounts("SELECT company_id, COUNT(*) FROM users WHERE company_id IS NOT NULL AND UPPER(role) = 'DRIVER' GROUP BY company_id");
        Map<Long, Long> deviceCounts = queryCompanyCounts("SELECT company_id, COUNT(*) FROM gps_devices WHERE company_id IS NOT NULL GROUP BY company_id");

        List<User> directoryUsers = userRepository.findByRoleIgnoreCaseInOrderByCreatedAtDesc(List.of("MANAGER", "CLIENT"));

        String normalizedRole = (role != null && !role.isBlank()) ? role.trim().toUpperCase(Locale.ROOT) : "ALL";
        String query = (search != null && !search.isBlank()) ? search.trim().toLowerCase(Locale.ROOT) : null;

        List<AdminDirectoryEntryDto> filtered = new ArrayList<>();
        for (User u : directoryUsers) {
            String uRole = u.getRole() != null ? u.getRole().toUpperCase(Locale.ROOT) : "";
            if ("FLEET_MANAGER".equals(normalizedRole) && !"MANAGER".equals(uRole)) continue;
            if ("MANAGER".equals(normalizedRole) && !"MANAGER".equals(uRole)) continue;
            if ("CLIENT".equals(normalizedRole) && !"CLIENT".equals(uRole)) continue;

            Company comp = u.getCompanyId() != null ? companiesById.get(u.getCompanyId()) : null;
            if (query != null) {
                boolean matchesName = u.getName() != null && u.getName().toLowerCase(Locale.ROOT).contains(query);
                boolean matchesEmail = u.getEmail() != null && u.getEmail().toLowerCase(Locale.ROOT).contains(query);
                boolean matchesCompany = comp != null && comp.getName() != null && comp.getName().toLowerCase(Locale.ROOT).contains(query);
                if (!matchesName && !matchesEmail && !matchesCompany) continue;
            }

            AdminCompanyQuotaDto companyDto = comp != null
                    ? toCompanyQuotaDto(
                            comp,
                            vehicleCounts.getOrDefault(comp.getId(), 0L),
                            driverCounts.getOrDefault(comp.getId(), 0L),
                            deviceCounts.getOrDefault(comp.getId(), 0L)
                      )
                    : null;

            filtered.add(new AdminDirectoryEntryDto(
                    u.getId(),
                    u.getName(),
                    u.getEmail(),
                    uRole,
                    u.getStatus(),
                    u.isDemo(),
                    u.getPhoneNumber(),
                    u.getCreatedAt(),
                    companyDto
            ));
        }

        long totalElements = filtered.size();
        int totalPages = totalElements == 0 ? 0 : (int) Math.ceil((double) totalElements / safeLimit);
        int fromIndex = Math.min(safePage * safeLimit, filtered.size());
        int toIndex = Math.min(fromIndex + safeLimit, filtered.size());

        return new AdminDirectoryPageDto(
                filtered.subList(fromIndex, toIndex),
                totalElements,
                totalPages,
                safePage,
                safeLimit
        );
    }

    @Transactional(readOnly = true)
    public AdminCompanyDetailsDto getCompanyDetails(Long companyId) {
        Company company = companyRepository.findById(companyId)
                .orElseThrow(() -> new ResourceNotFoundException("Company", "id", companyId));

        long vehicleCount = vehicleRepository.countByCompanyId(companyId);
        List<User> drivers = userRepository.findByCompanyIdAndRoleIgnoreCase(companyId, "DRIVER");
        List<GpsDevice> devices = gpsDeviceRepository.findByCompanyIdOrderByIdDesc(companyId);

        AdminCompanyQuotaDto companyDto = toCompanyQuotaDto(
                company,
                vehicleCount,
                drivers.size(),
                devices.size()
        );

        List<AdminUserSummaryDto> managers = userRepository.findByCompanyIdAndRoleIgnoreCase(companyId, "MANAGER").stream()
                .map(u -> new AdminUserSummaryDto(
                        u.getId(), u.getName(), u.getEmail(), u.getPhoneNumber(),
                        u.getStatus(), "COMPANY_MANAGER", u.getCreatedAt()
                ))
                .toList();

        // Include both company-bound clients and shippers who have booked shipments with this carrier company
        Map<Long, AdminUserSummaryDto> clientMap = new LinkedHashMap<>();
        for (User c : userRepository.findByCompanyIdAndRoleIgnoreCase(companyId, "CLIENT")) {
            clientMap.put(c.getId(), new AdminUserSummaryDto(
                    c.getId(), c.getName(), c.getEmail(), c.getPhoneNumber(),
                    c.getStatus(), "ASSIGNED_CLIENT", c.getCreatedAt()
            ));
        }
        List<Long> shipmentClientIds = queryShipmentClientIds(companyId);
        if (!shipmentClientIds.isEmpty()) {
            for (User c : userRepository.findAllById(shipmentClientIds)) {
                clientMap.putIfAbsent(c.getId(), new AdminUserSummaryDto(
                        c.getId(), c.getName(), c.getEmail(), c.getPhoneNumber(),
                        c.getStatus(), "SHIPMENT_CLIENT", c.getCreatedAt()
                ));
            }
        }

        // Batch-load driver profiles, vehicles, and devices to avoid N+1
        Map<Long, DriverProfile> profilesByUserId = driverProfileRepository.findByCompanyId(companyId, PageRequest.of(0, 1000))
                .getContent().stream()
                .collect(Collectors.toMap(DriverProfile::getUserId, Function.identity(), (a, b) -> a));

        Map<Long, Vehicle> vehiclesById = vehicleRepository.findByCompanyId(companyId, PageRequest.of(0, 1000))
                .getContent().stream()
                .collect(Collectors.toMap(Vehicle::getId, Function.identity(), (a, b) -> a));

        Map<Long, GpsDevice> deviceByDriverId = new HashMap<>();
        List<AdminUnassignedDeviceDto> unassignedDevices = new ArrayList<>();
        Instant onlineCutoff = Instant.now().minus(ONLINE_THRESHOLD_MINUTES, ChronoUnit.MINUTES);

        for (GpsDevice d : devices) {
            boolean online = d.getLastLocationUpdate() != null && d.getLastLocationUpdate().isAfter(onlineCutoff);
            if (d.getDriverId() != null) {
                deviceByDriverId.put(d.getDriverId(), d);
            } else {
                unassignedDevices.add(new AdminUnassignedDeviceDto(
                        d.getId(),
                        d.getDeviceName(),
                        d.getGpsDeviceIdentifier(),
                        online,
                        d.getLastLocationUpdate(),
                        d.getLastLatitude(),
                        d.getLastLongitude(),
                        d.getLastAccuracy()
                ));
            }
        }

        List<AdminDriverTelemetryDto> driverRows = new ArrayList<>();
        for (User dUser : drivers) {
            DriverProfile profile = profilesByUserId.get(dUser.getId());
            Vehicle vehicle = (profile != null && profile.getVehicleId() != null)
                    ? vehiclesById.get(profile.getVehicleId())
                    : null;
            GpsDevice dev = deviceByDriverId.get(dUser.getId());
            boolean connected = dev != null
                    && dev.getLastLocationUpdate() != null
                    && dev.getLastLocationUpdate().isAfter(onlineCutoff);

            driverRows.add(new AdminDriverTelemetryDto(
                    dUser.getId(),
                    dUser.getName(),
                    dUser.getEmail(),
                    dUser.getPhoneNumber(),
                    dUser.getStatus(),
                    profile != null ? profile.getLicenseNumber() : null,
                    profile != null && Boolean.TRUE.equals(profile.getIsAvailable()),
                    vehicle != null ? vehicle.getId() : null,
                    vehicle != null ? vehicle.getPlateNumber() : null,
                    vehicle != null ? vehicle.getModel() : null,
                    dev != null ? dev.getId() : null,
                    dev != null ? dev.getDeviceName() : null,
                    dev != null ? dev.getGpsDeviceIdentifier() : null,
                    connected,
                    dev != null ? dev.getLastLocationUpdate() : null,
                    dev != null ? dev.getLastLatitude() : null,
                    dev != null ? dev.getLastLongitude() : null,
                    dev != null ? dev.getLastAccuracy() : null
            ));
        }

        return new AdminCompanyDetailsDto(
                companyDto,
                managers,
                new ArrayList<>(clientMap.values()),
                driverRows,
                unassignedDevices
        );
    }

    @Transactional
    public AdminCompanyQuotaDto updateCompanyLimits(Long companyId, UpdateCompanyLimitsRequest request) {
        Company company = companyRepository.findById(companyId)
                .orElseThrow(() -> new ResourceNotFoundException("Company", "id", companyId));

        long currentVehicles = vehicleRepository.countByCompanyId(companyId);
        long currentDrivers = userRepository.countByCompanyIdAndRole(companyId, "DRIVER");
        long currentDevices = gpsDeviceRepository.countByCompanyId(companyId);

        if (request.maxVehicles() < currentVehicles) {
            throw new BusinessException(
                    "Cannot set maxVehicles to " + request.maxVehicles() + " because company currently has " + currentVehicles + " active vehicles.",
                    HttpStatus.BAD_REQUEST
            );
        }
        if (request.maxDrivers() < currentDrivers) {
            throw new BusinessException(
                    "Cannot set maxDrivers to " + request.maxDrivers() + " because company currently has " + currentDrivers + " active drivers.",
                    HttpStatus.BAD_REQUEST
            );
        }
        if (request.maxDevices() < currentDevices) {
            throw new BusinessException(
                    "Cannot set maxDevices to " + request.maxDevices() + " because company currently has " + currentDevices + " registered devices.",
                    HttpStatus.BAD_REQUEST
            );
        }

        company.setMaxVehicles(request.maxVehicles());
        company.setMaxDrivers(request.maxDrivers());
        company.setMaxDevices(request.maxDevices());
        Company saved = companyRepository.save(company);

        return toCompanyQuotaDto(saved, currentVehicles, currentDrivers, currentDevices);
    }

    private AdminCompanyQuotaDto toCompanyQuotaDto(Company comp, long vehicleCount, long driverCount, long deviceCount) {
        return new AdminCompanyQuotaDto(
                comp.getId(),
                comp.getName(),
                comp.getType(),
                comp.getStatus(),
                comp.isDemo(),
                vehicleCount,
                comp.getMaxVehicles(),
                driverCount,
                comp.getMaxDrivers(),
                deviceCount,
                comp.getMaxDevices(),
                comp.getCreatedAt()
        );
    }

    private Map<Long, Long> queryCompanyCounts(String sql) {
        Map<Long, Long> counts = new HashMap<>();
        if (jdbcTemplate == null) return counts;
        jdbcTemplate.query(sql, rs -> {
            long companyId = rs.getLong(1);
            long cnt = rs.getLong(2);
            counts.put(companyId, cnt);
        });
        return counts;
    }

    private List<Long> queryShipmentClientIds(Long companyId) {
        if (jdbcTemplate == null) return List.of();
        return jdbcTemplate.queryForList(
                "SELECT DISTINCT client_id FROM shipments WHERE transport_company_id = ? AND client_id IS NOT NULL",
                Long.class,
                companyId
        );
    }
}
