package com.fleetvane.shipment.application;

import java.util.Optional;

public interface ShipmentVehicleQueryPort {

    Optional<VehicleData> findById(Long vehicleId);

    void markInUse(Long vehicleId);

    default void markInUseWithLoad(Long vehicleId, Double weightKg, Double volumeM3) {
        markInUse(vehicleId);
    }

    default void adjustOrReleaseLoad(Long vehicleId, Double subtractWeightKg, Double subtractVolumeM3, boolean releaseToAvailable) {}

    record VehicleData(
            Long id,
            String plateNumber,
            String type,
            String model,
            Double lat,
            Double lng,
            Double heading,
            String status,
            Long companyId,
            Double capacity,
            Double maxVolumeM3,
            Double currentWeightKg,
            Double currentVolumeM3
    ) {
        public VehicleData(Long id, String plateNumber, String type, String model,
                           Double lat, Double lng, Double heading, String status, Long companyId) {
            this(id, plateNumber, type, model, lat, lng, heading, status, companyId, null, null, null, null);
        }
    }
}
