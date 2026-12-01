package com.fleetvane.routing.application;

import java.util.List;

public interface ShipmentQueryPort {
    List<ShipmentData> findAllById(List<Long> shipmentIds);

    default List<ShipmentData> findAllByIdAndCompanyId(List<Long> shipmentIds, Long companyId) {
        return findAllById(shipmentIds);
    }

    record ShipmentData(Long id, Double deliveryLatitude, Double deliveryLongitude, Long weightGrams, Double volumeM3) {}
}
