package com.fleetvane.routing.application;

import java.util.List;

public interface FleetQueryPort {
    List<VehicleData> findAllById(List<Long> vehicleIds);

    default List<VehicleData> findAllByIdAndCompanyId(List<Long> vehicleIds, Long companyId) {
        return findAllById(vehicleIds);
    }

    record VehicleData(Long id, Long originalId, Double lat, Double lng, Long capacityGrams, Double volumeM3) {}
}
