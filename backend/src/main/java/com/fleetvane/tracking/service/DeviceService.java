package com.fleetvane.tracking.service;

import com.fleetvane.auth.entity.User;
import com.fleetvane.auth.repository.UserRepository;
import com.fleetvane.driver.entity.DriverProfile;
import com.fleetvane.driver.repository.DriverProfileRepository;
import com.fleetvane.shared.entity.Company;
import com.fleetvane.shared.exception.BusinessException;
import com.fleetvane.shared.exception.ResourceNotFoundException;
import com.fleetvane.shared.repository.CompanyRepository;
import com.fleetvane.tracking.application.VehiclePersistencePort;
import com.fleetvane.tracking.dto.CreateGpsDeviceRequest;
import com.fleetvane.tracking.dto.GpsDeviceDto;
import com.fleetvane.tracking.dto.UpdateGpsDeviceRequest;
import com.fleetvane.tracking.entity.GpsDevice;
import com.fleetvane.tracking.repository.GpsDeviceRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
public class DeviceService {

    private static final long ONLINE_THRESHOLD_MINUTES = 10L;
    private static final int DEFAULT_MAX_DEVICES = 20;

    private final GpsDeviceRepository deviceRepository;
    private final UserRepository userRepository;
    private final DriverProfileRepository driverProfileRepository;
    private final VehiclePersistencePort vehiclePersistencePort;
    private final CompanyRepository companyRepository;

    @Autowired
    public DeviceService(GpsDeviceRepository deviceRepository,
                         UserRepository userRepository,
                         DriverProfileRepository driverProfileRepository,
                         VehiclePersistencePort vehiclePersistencePort,
                         CompanyRepository companyRepository) {
        this.deviceRepository = deviceRepository;
        this.userRepository = userRepository;
        this.driverProfileRepository = driverProfileRepository;
        this.vehiclePersistencePort = vehiclePersistencePort;
        this.companyRepository = companyRepository;
    }

    public DeviceService(GpsDeviceRepository deviceRepository,
                         UserRepository userRepository,
                         DriverProfileRepository driverProfileRepository,
                         VehiclePersistencePort vehiclePersistencePort) {
        this(deviceRepository, userRepository, driverProfileRepository, vehiclePersistencePort, null);
    }

    @Transactional(readOnly = true)
    public List<GpsDeviceDto> getAllDevices(Long companyId) {
        if (companyId == null) {
            throw new BusinessException("Your account is not assigned to a company", HttpStatus.FORBIDDEN);
        }
        List<GpsDevice> devices = deviceRepository.findByCompanyIdOrderByIdDesc(companyId);
        if (devices.isEmpty()) {
            return List.of();
        }

        List<Long> driverIds = devices.stream()
                .map(GpsDevice::getDriverId)
                .filter(Objects::nonNull)
                .distinct()
                .toList();

        Map<Long, User> usersById = driverIds.isEmpty()
                ? new HashMap<>()
                : userRepository.findAllById(driverIds).stream()
                        .collect(Collectors.toMap(User::getId, Function.identity(), (a, b) -> a));

        Map<Long, DriverProfile> profilesByUserId = new HashMap<>();
        for (Long dId : driverIds) {
            driverProfileRepository.findByUserId(dId).ifPresent(p -> profilesByUserId.put(dId, p));
        }

        return devices.stream()
                .map(d -> {
                    Long dDriverId = d.getDriverId();
                    User drv = dDriverId != null ? usersById.get(dDriverId) : null;
                    DriverProfile prof = dDriverId != null ? profilesByUserId.get(dDriverId) : null;
                    return mapToDto(d, drv, prof);
                })
                .toList();
    }

    @Transactional
    public GpsDeviceDto createDevice(Long companyId, CreateGpsDeviceRequest request) {
        if (companyId == null) {
            throw new BusinessException("Your account is not assigned to a company", HttpStatus.FORBIDDEN);
        }

        int maxDevices = (companyRepository != null)
                ? companyRepository.findById(companyId).map(Company::getMaxDevices).orElse(DEFAULT_MAX_DEVICES)
                : DEFAULT_MAX_DEVICES;
        long currentDevices = deviceRepository.countByCompanyId(companyId);
        if (currentDevices >= maxDevices) {
            throw new BusinessException("Company limit reached: Maximum " + maxDevices + " devices allowed", HttpStatus.BAD_REQUEST);
        }

        String normalizedId = request.identifier().trim();
        if (normalizedId.isEmpty()) {
            throw new BusinessException("Device identifier is required", HttpStatus.BAD_REQUEST);
        }
        if (deviceRepository.existsByGpsDeviceIdentifier(normalizedId)) {
            throw new BusinessException("A GPS device with this identifier already exists", HttpStatus.CONFLICT);
        }

        User assignedDriver = validateAndResolveDriver(companyId, request.driverId(), null);

        GpsDevice device = new GpsDevice();
        device.setCompanyId(companyId);
        device.setDeviceName(request.name().trim());
        device.setGpsDeviceIdentifier(normalizedId);
        device.setDriverId(assignedDriver != null ? assignedDriver.getId() : null);

        GpsDevice saved = deviceRepository.save(device);
        DriverProfile profile = assignedDriver != null
                ? driverProfileRepository.findByUserId(assignedDriver.getId()).orElse(null)
                : null;
        return mapToDto(saved, assignedDriver, profile);
    }

    @Transactional
    public GpsDeviceDto updateDevice(Long id, Long companyId, UpdateGpsDeviceRequest request) {
        if (companyId == null) {
            throw new BusinessException("Your account is not assigned to a company", HttpStatus.FORBIDDEN);
        }
        GpsDevice device = deviceRepository.findByIdAndCompanyId(id, companyId)
                .orElseThrow(() -> new ResourceNotFoundException("GpsDevice", "id", id));

        String normalizedId = request.identifier().trim();
        if (normalizedId.isEmpty()) {
            throw new BusinessException("Device identifier is required", HttpStatus.BAD_REQUEST);
        }
        deviceRepository.findByGpsDeviceIdentifier(normalizedId)
                .filter(existing -> !existing.getId().equals(id))
                .ifPresent(existing -> {
                    throw new BusinessException("A GPS device with this identifier already exists", HttpStatus.CONFLICT);
                });

        User assignedDriver = validateAndResolveDriver(companyId, request.driverId(), id);

        device.setDeviceName(request.name().trim());
        device.setGpsDeviceIdentifier(normalizedId);
        device.setDriverId(assignedDriver != null ? assignedDriver.getId() : null);

        GpsDevice saved = deviceRepository.save(device);
        DriverProfile profile = assignedDriver != null
                ? driverProfileRepository.findByUserId(assignedDriver.getId()).orElse(null)
                : null;
        return mapToDto(saved, assignedDriver, profile);
    }

    @Transactional
    public void deleteDevice(Long id, Long companyId) {
        if (companyId == null) {
            throw new BusinessException("Your account is not assigned to a company", HttpStatus.FORBIDDEN);
        }
        GpsDevice device = deviceRepository.findByIdAndCompanyId(id, companyId)
                .orElseThrow(() -> new ResourceNotFoundException("GpsDevice", "id", id));
        deviceRepository.delete(device);
    }

    private User validateAndResolveDriver(Long companyId, Long driverId, Long currentDeviceId) {
        if (driverId == null) {
            return null;
        }
        User driver = userRepository.findById(driverId)
                .orElseThrow(() -> new ResourceNotFoundException("Driver", "id", driverId));
        if (!"DRIVER".equalsIgnoreCase(driver.getRole())) {
            throw new BusinessException("Selected user is not a driver", HttpStatus.BAD_REQUEST);
        }
        if (!companyId.equals(driver.getCompanyId())) {
            throw new BusinessException("Driver does not belong to your company", HttpStatus.FORBIDDEN);
        }
        deviceRepository.findByDriverId(driverId)
                .filter(existing -> currentDeviceId == null || !existing.getId().equals(currentDeviceId))
                .ifPresent(existing -> {
                    throw new BusinessException(
                            "This driver is already linked to device '" + existing.getDeviceName() + "'",
                            HttpStatus.CONFLICT);
                });
        return driver;
    }

    private GpsDeviceDto mapToDto(GpsDevice device, User driver, DriverProfile profile) {
        Long vehicleId = profile != null ? profile.getVehicleId() : null;
        String vehiclePlate = vehicleId != null ? vehiclePersistencePort.getPlateNumber(vehicleId) : null;
        boolean online = device.getLastLocationUpdate() != null
                && device.getLastLocationUpdate().isAfter(Instant.now().minus(ONLINE_THRESHOLD_MINUTES, ChronoUnit.MINUTES));

        return new GpsDeviceDto(
                device.getId(),
                device.getDeviceName(),
                device.getGpsDeviceIdentifier(),
                device.getDriverId(),
                driver != null ? driver.getName() : null,
                driver != null ? driver.getEmail() : null,
                driver != null ? driver.getPhoneNumber() : null,
                vehicleId,
                vehiclePlate,
                device.getLastLatitude(),
                device.getLastLongitude(),
                device.getLastSpeed(),
                device.getLastAccuracy(),
                device.getLastHeading(),
                device.getLastLocationUpdate(),
                online,
                device.getCompanyId(),
                device.getCreatedAt(),
                device.getUpdatedAt()
        );
    }
}
