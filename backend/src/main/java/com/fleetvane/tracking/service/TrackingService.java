package com.fleetvane.tracking.service;

import com.fleetvane.driver.entity.DriverProfile;
import com.fleetvane.driver.repository.DriverProfileRepository;
import com.fleetvane.shared.exception.BusinessException;
import com.fleetvane.shared.exception.ResourceNotFoundException;
import com.fleetvane.shipment.repository.ShipmentRepository;
import com.fleetvane.tracking.application.VehiclePersistencePort;
import com.fleetvane.tracking.dto.LocationUpdateRequest;
import com.fleetvane.tracking.dto.VehicleLocationEvent;
import com.fleetvane.tracking.entity.GpsEvent;
import com.fleetvane.tracking.repository.GpsEventRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

/**
 * GPS telemetry ingestion + history reads.
 *
 * Broadcasts on two scoped WebSocket channels (Fleetbase pattern):
 *   /topic/fleet.vehicles            - manager live-map (all vehicles)
 *   /topic/shipment.{id}.tracking   - client tracking page (per-shipment)
 */
@Service
public class TrackingService {

    private final VehiclePersistencePort vehiclePersistencePort;
    private final GpsEventRepository gpsEventRepository;
    private final DriverProfileRepository driverProfileRepository;
    private final ShipmentRepository shipmentRepository;
    private final SimpMessagingTemplate ws;

    public TrackingService(VehiclePersistencePort vehiclePersistencePort,
                           GpsEventRepository gpsEventRepository,
                           DriverProfileRepository driverProfileRepository,
                           ShipmentRepository shipmentRepository,
                           SimpMessagingTemplate ws) {
        this.vehiclePersistencePort = vehiclePersistencePort;
        this.gpsEventRepository = gpsEventRepository;
        this.driverProfileRepository = driverProfileRepository;
        this.shipmentRepository = shipmentRepository;
        this.ws = ws;
    }

    private void enforceVehicleAccess(Long vehicleId, String role, Long userId, Long companyId) {
        if ("DRIVER".equals(role)) {
            DriverProfile profile = driverProfileRepository.findByUserId(userId)
                    .orElseThrow(() -> new BusinessException("No driver profile found", HttpStatus.FORBIDDEN));
            if (!vehicleId.equals(profile.getVehicleId())) {
                throw new BusinessException("You are not assigned to this vehicle", HttpStatus.FORBIDDEN);
            }
            return;
        }
        if (companyId != null) {
            Long vehicleCompanyId = vehiclePersistencePort.getCompanyId(vehicleId);
            if (vehicleCompanyId != null && !companyId.equals(vehicleCompanyId)) {
                throw new BusinessException("Vehicle does not belong to your company", HttpStatus.FORBIDDEN);
            }
        }
    }

    @Transactional
    public void updateVehicleLocation(Long vehicleId, LocationUpdateRequest request, String role, Long userId) {
        updateVehicleLocation(vehicleId, request, role, userId, null);
    }

    @Transactional
    public void updateVehicleLocation(Long vehicleId, LocationUpdateRequest request, String role, Long userId, Long companyId) {
        enforceVehicleAccess(vehicleId, role, userId, companyId);

        double heading = request.heading() != null ? request.heading() : 0.0;
        double speed   = request.speed()   != null ? request.speed()   : 0.0;

        vehiclePersistencePort.applyGpsLocation(vehicleId, request.lat(), request.lng(), heading);
        GpsEvent gpsEvent = new GpsEvent(vehicleId, request.lat(), request.lng(), heading, speed);
        if ("DRIVER".equals(role)) {
            gpsEvent.setDriverId(userId);
        }
        Long resolvedCompanyId = companyId != null ? companyId : vehiclePersistencePort.getCompanyId(vehicleId);
        gpsEvent.setCompanyId(resolvedCompanyId);
        gpsEventRepository.save(gpsEvent);

        // Find the active shipment for this vehicle (DISPATCHED or IN_TRANSIT)
        var activeShipmentOpt = shipmentRepository.findTopByVehicleIdAndStatusIn(vehicleId, List.of("DISPATCHED", "IN_TRANSIT"));
        Long activeShipmentId = activeShipmentOpt.map(s -> s.getId()).orElse(null);

        if (activeShipmentOpt.isPresent()) {
            var shipment = activeShipmentOpt.get();
            if (shipment.getDeliveryLatitude() != null && shipment.getDeliveryLongitude() != null) {
                double distance = com.fleetvane.util.DistanceCalculator.calculateHaversineDistance(
                        request.lat(), request.lng(), shipment.getDeliveryLatitude(), shipment.getDeliveryLongitude()
                );
                if (distance <= 50.0 && !"ARRIVED".equals(shipment.getStatus())) {
                    shipment.setStatus("ARRIVED");
                    shipmentRepository.save(shipment);
                    ws.convertAndSend("/topic/shipment." + shipment.getId() + ".tracking", "✅ Shipment #" + shipment.getId() + " ARRIVED at destination.");
                }
            }
        }

        VehicleLocationEvent event = new VehicleLocationEvent(
                vehicleId,
                vehiclePersistencePort.getPlateNumber(vehicleId),
                request.lat(),
                request.lng(),
                heading,
                speed,
                vehiclePersistencePort.getStatus(vehicleId),
                activeShipmentId,
                activeShipmentId,
                "DRIVER".equals(role) ? userId : null,
                null,
                null,
                resolvedCompanyId,
                false
        );

        if (resolvedCompanyId != null) {
            ws.convertAndSend("/topic/company." + resolvedCompanyId + ".vehicles", event);
        }
        // Broadcast to admin live-map
        ws.convertAndSend("/topic/fleet.vehicles", event);

        // Broadcast to per-shipment tracking page
        if (activeShipmentId != null) {
            ws.convertAndSend("/topic/shipment." + activeShipmentId + ".tracking", event);
        }
    }

    @Transactional(readOnly = true)
    public Page<GpsEvent> getVehicleHistory(Long vehicleId, Pageable pageable, String role, Long userId) {
        return getVehicleHistory(vehicleId, pageable, role, userId, null);
    }

    @Transactional(readOnly = true)
    public Page<GpsEvent> getVehicleHistory(Long vehicleId, Pageable pageable, String role, Long userId, Long companyId) {
        enforceVehicleAccess(vehicleId, role, userId, companyId);
        if (!vehiclePersistencePort.vehicleExists(vehicleId)) {
            throw new ResourceNotFoundException("Vehicle", "id", vehicleId);
        }
        return gpsEventRepository.findByVehicleIdOrderByRecordedAtDesc(vehicleId, pageable);
    }
}