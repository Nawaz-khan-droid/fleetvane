package com.fleetvane.fleet.adapter;

import com.fleetvane.fleet.entity.Vehicle;
import com.fleetvane.fleet.repository.VehicleRepository;
import com.fleetvane.shipment.application.ShipmentVehicleQueryPort;
import org.springframework.stereotype.Component;

import java.util.Optional;

@Component
public class ShipmentVehicleQueryAdapter implements ShipmentVehicleQueryPort {

    private final VehicleRepository vehicleRepository;

    public ShipmentVehicleQueryAdapter(VehicleRepository vehicleRepository) {
        this.vehicleRepository = vehicleRepository;
    }

    @Override
    public Optional<VehicleData> findById(Long vehicleId) {
        return vehicleRepository.findById(vehicleId).map(this::toData);
    }

    @Override
    public void markInUse(Long vehicleId) {
        vehicleRepository.findById(vehicleId).ifPresent(vehicle -> {
            vehicle.setStatus("IN_USE");
            vehicleRepository.save(vehicle);
        });
    }

    @Override
    public void markInUseWithLoad(Long vehicleId, Double weightKg, Double volumeM3) {
        vehicleRepository.findById(vehicleId).ifPresent(vehicle -> {
            vehicle.setStatus("IN_USE");
            vehicle.setCurrentWeightKg(weightKg != null ? Math.max(0.0, weightKg) : 0.0);
            vehicle.setCurrentVolumeM3(volumeM3 != null ? Math.max(0.0, volumeM3) : 0.0);
            vehicleRepository.save(vehicle);
        });
    }

    @Override
    public void adjustOrReleaseLoad(Long vehicleId, Double subtractWeightKg, Double subtractVolumeM3, boolean releaseToAvailable) {
        vehicleRepository.findById(vehicleId).ifPresent(vehicle -> {
            if (releaseToAvailable) {
                vehicle.setStatus("AVAILABLE");
                vehicle.setCurrentWeightKg(0.0);
                vehicle.setCurrentVolumeM3(0.0);
            } else {
                double currentW = vehicle.getCurrentWeightKg() != null ? vehicle.getCurrentWeightKg() : 0.0;
                double subW = subtractWeightKg != null ? Math.max(0.0, subtractWeightKg) : 0.0;
                double currentV = vehicle.getCurrentVolumeM3() != null ? vehicle.getCurrentVolumeM3() : 0.0;
                double subV = subtractVolumeM3 != null ? Math.max(0.0, subtractVolumeM3) : 0.0;
                vehicle.setCurrentWeightKg(Math.max(0.0, currentW - subW));
                vehicle.setCurrentVolumeM3(Math.max(0.0, currentV - subV));
            }
            vehicleRepository.save(vehicle);
        });
    }

    private VehicleData toData(Vehicle vehicle) {
        return new VehicleData(
                vehicle.getId(),
                vehicle.getPlateNumber(),
                vehicle.getType(),
                vehicle.getModel(),
                vehicle.getLat(),
                vehicle.getLng(),
                vehicle.getHeading(),
                vehicle.getStatus(),
                vehicle.getCompanyId(),
                vehicle.getCapacity(),
                vehicle.getMaxVolumeM3(),
                vehicle.getCurrentWeightKg(),
                vehicle.getCurrentVolumeM3()
        );
    }
}
