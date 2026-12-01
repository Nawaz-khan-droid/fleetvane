package com.fleetvane.tracking.repository;

import com.fleetvane.tracking.entity.GpsDevice;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

@Repository
public interface GpsDeviceRepository extends JpaRepository<GpsDevice, Long> {
    List<GpsDevice> findByCompanyIdOrderByIdDesc(Long companyId);
    Optional<GpsDevice> findByIdAndCompanyId(Long id, Long companyId);
    Optional<GpsDevice> findByGpsDeviceIdentifier(String gpsDeviceIdentifier);
    Optional<GpsDevice> findByDriverId(Long driverId);
    boolean existsByGpsDeviceIdentifier(String gpsDeviceIdentifier);
    long countByCompanyId(Long companyId);
    long countByLastLocationUpdateAfter(Instant since);
}
