package com.fleetvane.tracking.service;

import com.fleetvane.driver.entity.DriverProfile;
import com.fleetvane.driver.repository.DriverProfileRepository;
import com.fleetvane.shipment.entity.Shipment;
import com.fleetvane.shipment.repository.ShipmentRepository;
import com.fleetvane.tracking.application.VehiclePersistencePort;
import com.fleetvane.tracking.dto.VehicleLocationEvent;
import com.fleetvane.tracking.entity.GpsDevice;
import com.fleetvane.tracking.entity.GpsEvent;
import com.fleetvane.tracking.repository.GpsDeviceRepository;
import com.fleetvane.tracking.repository.GpsEventRepository;
import com.fleetvane.util.DistanceCalculator;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

@Service
public class GpsPingService {

    private static final Logger log = LoggerFactory.getLogger(GpsPingService.class);
    static final double MAX_ALLOWED_ACCURACY_METERS = 100.0;

    private final GpsDeviceRepository deviceRepository;
    private final DriverProfileRepository driverProfileRepository;
    private final ShipmentRepository shipmentRepository;
    private final VehiclePersistencePort vehiclePersistencePort;
    private final GpsEventRepository gpsEventRepository;
    private final SimpMessagingTemplate ws;

    public GpsPingService(GpsDeviceRepository deviceRepository,
                          DriverProfileRepository driverProfileRepository,
                          ShipmentRepository shipmentRepository,
                          VehiclePersistencePort vehiclePersistencePort,
                          GpsEventRepository gpsEventRepository,
                          SimpMessagingTemplate ws) {
        this.deviceRepository = deviceRepository;
        this.driverProfileRepository = driverProfileRepository;
        this.shipmentRepository = shipmentRepository;
        this.vehiclePersistencePort = vehiclePersistencePort;
        this.gpsEventRepository = gpsEventRepository;
        this.ws = ws;
    }

    public record PingPayload(
        String deviceIdentifier,
        Double latitude,
        Double longitude,
        Double speed,
        Double accuracy,
        Double heading
    ) {}

    /**
     * Ingests a Traccar Client GPS ping safely.
     * Ignores invalid coordinates or noisy pings with accuracy > 100.0 meters.
     */
    @Transactional
    public boolean processPing(PingPayload ping) {
        if (ping == null || ping.deviceIdentifier() == null || ping.deviceIdentifier().isBlank()) {
            return false;
        }
        Double lat = ping.latitude();
        Double lon = ping.longitude();
        if (lat == null || lon == null || !Double.isFinite(lat) || !Double.isFinite(lon)) {
            return false;
        }
        if (lat < -90.0 || lat > 90.0 || lon < -180.0 || lon > 180.0) {
            return false;
        }
        if (lat == 0.0 && lon == 0.0) {
            return false;
        }
        if (ping.accuracy() != null && Double.isFinite(ping.accuracy()) && ping.accuracy() > MAX_ALLOWED_ACCURACY_METERS) {
            log.debug("Ignoring noisy GPS ping for identifier={} accuracy={}m", ping.deviceIdentifier(), ping.accuracy());
            return false;
        }

        Optional<GpsDevice> deviceOpt = deviceRepository.findByGpsDeviceIdentifier(ping.deviceIdentifier().trim());
        if (deviceOpt.isEmpty()) {
            log.debug("Received GPS ping for unregistered identifier={}", ping.deviceIdentifier());
            return false;
        }

        GpsDevice device = deviceOpt.get();
        double speed = (ping.speed() != null && Double.isFinite(ping.speed()) && ping.speed() >= 0.0)
                ? ping.speed() : 0.0;
        double heading = computeHeading(device, lat, lon, ping.heading());

        device.setLastLatitude(lat);
        device.setLastLongitude(lon);
        device.setLastSpeed(speed);
        device.setLastAccuracy(ping.accuracy());
        device.setLastHeading(heading);
        device.setLastLocationUpdate(Instant.now());
        deviceRepository.save(device);

        Long driverId = device.getDriverId();
        Long vehicleId = resolveDriverVehicleId(driverId);
        Long activeShipmentId = null;
        String plateNumber = device.getDeviceName();
        String vehicleStatus = "IN_USE";

        if (vehicleId != null && vehiclePersistencePort.vehicleExists(vehicleId)) {
            vehiclePersistencePort.applyGpsLocation(vehicleId, lat, lon, heading);
            plateNumber = vehiclePersistencePort.getPlateNumber(vehicleId);
            vehicleStatus = vehiclePersistencePort.getStatus(vehicleId);

            GpsEvent eventRecord = new GpsEvent(vehicleId, lat, lon, heading, speed);
            eventRecord.setDriverId(driverId);
            eventRecord.setCompanyId(device.getCompanyId());
            gpsEventRepository.save(eventRecord);

            Optional<Shipment> activeShipmentOpt = shipmentRepository.findTopByVehicleIdAndStatusIn(
                    vehicleId, List.of("DISPATCHED", "IN_TRANSIT", "EN_ROUTE_TO_PICKUP", "AT_PICKUP"));
            if (activeShipmentOpt.isPresent()) {
                Shipment shipment = activeShipmentOpt.get();
                activeShipmentId = shipment.getId();
                if ("IN_TRANSIT".equals(shipment.getStatus())
                        && shipment.getDeliveryLatitude() != null
                        && shipment.getDeliveryLongitude() != null) {
                    double distanceMeters = DistanceCalculator.calculateHaversineDistance(
                            lat, lon, shipment.getDeliveryLatitude(), shipment.getDeliveryLongitude());
                    if (distanceMeters <= 50.0) {
                        shipment.setStatus("ARRIVED");
                        shipmentRepository.save(shipment);
                        ws.convertAndSend(
                                "/topic/shipment." + shipment.getId() + ".tracking",
                                "✅ Shipment #" + shipment.getId() + " ARRIVED at destination.");
                    }
                }
            }
        }

        VehicleLocationEvent wsEvent = new VehicleLocationEvent(
                vehicleId,
                plateNumber,
                lat,
                lon,
                heading,
                speed,
                vehicleStatus,
                activeShipmentId,
                activeShipmentId,
                driverId,
                device.getId(),
                device.getDeviceName(),
                device.getCompanyId(),
                false
        );

        if (device.getCompanyId() != null) {
            ws.convertAndSend("/topic/company." + device.getCompanyId() + ".vehicles", wsEvent);
            ws.convertAndSend("/topic/company." + device.getCompanyId() + ".devices", wsEvent);
        }
        ws.convertAndSend("/topic/fleet.vehicles", wsEvent);
        ws.convertAndSend("/topic/fleet.devices", wsEvent);
        if (activeShipmentId != null) {
            ws.convertAndSend("/topic/shipment." + activeShipmentId + ".tracking", wsEvent);
        }

        return true;
    }

    private Long resolveDriverVehicleId(Long driverId) {
        if (driverId == null) {
            return null;
        }
        Optional<DriverProfile> profileOpt = driverProfileRepository.findByUserId(driverId);
        if (profileOpt.isPresent() && profileOpt.get().getVehicleId() != null) {
            return profileOpt.get().getVehicleId();
        }
        var activePage = shipmentRepository.findByDriverIdAndStatusIn(
                driverId,
                List.of("ASSIGNED", "EN_ROUTE_TO_PICKUP", "AT_PICKUP", "DISPATCHED", "IN_TRANSIT"),
                org.springframework.data.domain.PageRequest.of(0, 5));
        if (activePage == null) {
            return null;
        }
        return activePage.getContent().stream()
                .map(Shipment::getVehicleId)
                .filter(java.util.Objects::nonNull)
                .findFirst()
                .orElse(null);
    }

    private double computeHeading(GpsDevice device, double newLat, double newLon, Double incomingHeading) {
        if (incomingHeading != null && Double.isFinite(incomingHeading) && incomingHeading >= 0.0) {
            return incomingHeading % 360.0;
        }
        if (device.getLastLatitude() != null && device.getLastLongitude() != null
                && (Math.abs(newLat - device.getLastLatitude()) > 1e-6
                    || Math.abs(newLon - device.getLastLongitude()) > 1e-6)) {
            double dLng = Math.toRadians(newLon - device.getLastLongitude());
            double lat1 = Math.toRadians(device.getLastLatitude());
            double lat2 = Math.toRadians(newLat);
            double y = Math.sin(dLng) * Math.cos(lat2);
            double x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLng);
            return (Math.toDegrees(Math.atan2(y, x)) + 360.0) % 360.0;
        }
        return device.getLastHeading() != null ? device.getLastHeading() : 0.0;
    }
}
