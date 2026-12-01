package com.fleetvane.fleet.service;

import com.fleetvane.fleet.dto.CreateVehicleRequest;
import com.fleetvane.fleet.dto.VehicleDto;
import com.fleetvane.fleet.entity.Vehicle;
import com.fleetvane.fleet.entity.Depot;
import com.fleetvane.fleet.repository.DepotRepository;
import com.fleetvane.fleet.repository.VehicleRepository;
import com.fleetvane.shared.entity.Company;
import com.fleetvane.shared.exception.BusinessException;
import com.fleetvane.shared.exception.ResourceNotFoundException;
import com.fleetvane.shared.repository.CompanyRepository;
import org.springframework.http.HttpStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class VehicleService {
    
    private static final int DEFAULT_MAX_VEHICLES = 20;

    private final VehicleRepository vehicleRepository;
    private final DepotRepository depotRepository;
    private final com.fleetvane.driver.repository.DriverProfileRepository driverProfileRepository;
    private final CompanyRepository companyRepository;

    @org.springframework.beans.factory.annotation.Autowired
    public VehicleService(VehicleRepository vehicleRepository,
                          DepotRepository depotRepository,
                          com.fleetvane.driver.repository.DriverProfileRepository driverProfileRepository,
                          CompanyRepository companyRepository) {
        this.vehicleRepository = vehicleRepository;
        this.depotRepository = depotRepository;
        this.driverProfileRepository = driverProfileRepository;
        this.companyRepository = companyRepository;
    }

    public VehicleService(VehicleRepository vehicleRepository,
                          DepotRepository depotRepository,
                          com.fleetvane.driver.repository.DriverProfileRepository driverProfileRepository) {
        this(vehicleRepository, depotRepository, driverProfileRepository, null);
    }

    public VehicleService(VehicleRepository vehicleRepository, DepotRepository depotRepository) {
        this(vehicleRepository, depotRepository, null, null);
    }
    
    @Transactional(readOnly = true)
    public Page<VehicleDto> getAllVehicles(Long companyId, Pageable pageable, String status) {
        if (companyId == null) {
            return Page.empty(pageable);
        }
        if (status != null && !status.isBlank()) {
            return vehicleRepository.findByCompanyIdAndStatus(companyId, status, pageable).map(this::mapToDto);
        }
        return vehicleRepository.findByCompanyId(companyId, pageable).map(this::mapToDto);
    }

    @Transactional(readOnly = true)
    public java.util.Optional<VehicleDto> getVehicleForDriver(Long driverUserId, Long companyId) {
        if (driverProfileRepository == null || driverUserId == null) {
            return java.util.Optional.empty();
        }
        return driverProfileRepository.findByUserId(driverUserId)
                .map(com.fleetvane.driver.entity.DriverProfile::getVehicleId)
                .flatMap(vehicleId -> companyId != null
                        ? vehicleRepository.findByIdAndCompanyId(vehicleId, companyId)
                        : vehicleRepository.findById(vehicleId))
                .map(this::mapToDto);
    }
    
    @Transactional(readOnly = true)
    public VehicleDto getVehicleById(Long id, Long companyId) {
        return vehicleRepository.findByIdAndCompanyId(id, companyId)
            .map(this::mapToDto)
            .orElseThrow(() -> new ResourceNotFoundException("Vehicle", "id", id));
    }
    
    @Transactional
    public VehicleDto createVehicle(Long companyId, CreateVehicleRequest request) {
        int maxVehicles = (companyId != null && companyRepository != null)
                ? companyRepository.findById(companyId).map(Company::getMaxVehicles).orElse(DEFAULT_MAX_VEHICLES)
                : DEFAULT_MAX_VEHICLES;
        long vehicleCount = vehicleRepository.countByCompanyId(companyId);
        if (vehicleCount >= maxVehicles) {
            throw new BusinessException("Company limit reached: Maximum " + maxVehicles + " vehicles allowed", HttpStatus.BAD_REQUEST);
        }

        // NO hardcoded geographic defaults in production: the initial position must come
        // from real data — an explicit coordinate pair or a configured Depot.
        if (request.lat() == null || request.lng() == null) {
            if (request.depotId() == null) {
                throw new BusinessException(
                    "Vehicle creation requires either explicit lat/lng coordinates or a depotId. " +
                    "Refusing to place vehicles at a hardcoded default location.",
                    HttpStatus.BAD_REQUEST);
            }
        }

        Double initialLat;
        Double initialLng;

        if (request.lat() != null && request.lng() != null) {
            initialLat = request.lat();
            initialLng = request.lng();
        } else {
            Depot depot = depotRepository.findById(request.depotId())
                .orElseThrow(() -> new ResourceNotFoundException("Depot", "id", request.depotId()));
            initialLat = depot.getLat();
            initialLng = depot.getLng();
        }

        Vehicle vehicle = new Vehicle(
            request.plateNumber(),
            request.type(),
            request.model(),
            request.capacity(),
            request.fuelType(),
            "AVAILABLE",
            initialLat,
            initialLng,
            0.0
        );
        // Set volumetric defaults that the DB requires as NOT NULL
        vehicle.setMaxVolumeM3(30.0);
        vehicle.setCurrentWeightKg(0.0);
        vehicle.setCurrentVolumeM3(0.0);
        // Persist the depot association if provided
        if (request.depotId() != null) {
            vehicle.setDepotId(request.depotId());
        }
        vehicle.setCompanyId(companyId);
        return mapToDto(vehicleRepository.save(vehicle));
    }
    
    @Transactional
    public VehicleDto updateStatus(Long id, Long companyId, String status) {
        Vehicle vehicle = vehicleRepository.findByIdAndCompanyId(id, companyId)
            .orElseThrow(() -> new ResourceNotFoundException("Vehicle", "id", id));
        vehicle.setStatus(status);
        return mapToDto(vehicleRepository.save(vehicle));
    }

    @Transactional
    public void deleteVehicle(Long id, Long companyId) {
        Vehicle vehicle = vehicleRepository.findByIdAndCompanyId(id, companyId)
                .orElseThrow(() -> new ResourceNotFoundException("Vehicle", "id", id));
        try {
            vehicleRepository.delete(vehicle);
        } catch (org.springframework.dao.DataIntegrityViolationException e) {
            throw new BusinessException("Cannot delete vehicle because it is still referenced by other records (e.g. shipments or driver assignments).", HttpStatus.CONFLICT);
        }
    }

    private VehicleDto mapToDto(Vehicle vehicle) {
        return new VehicleDto(
            vehicle.getId(),
            vehicle.getPlateNumber(),
            vehicle.getType(),
            vehicle.getModel(),
            vehicle.getCapacity(),
            vehicle.getFuelType(),
            vehicle.getStatus(),
            vehicle.getLat(),
            vehicle.getLng(),
            vehicle.getHeading(),
            vehicle.getMaxVolumeM3(),
            vehicle.getCurrentWeightKg(),
            vehicle.getCurrentVolumeM3(),
            vehicle.getDepotId(),
            vehicle.getCreatedAt(),
            vehicle.getUpdatedAt()
        );
    }
}
