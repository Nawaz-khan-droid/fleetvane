package com.fleetvane.tracking.entity;

import com.fleetvane.shared.entity.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

import java.time.Instant;

@Entity
@Table(name = "gps_devices")
public class GpsDevice extends BaseEntity {

    @Column(name = "company_id", nullable = false)
    private Long companyId;

    @Column(name = "driver_id", unique = true)
    private Long driverId;

    @Column(name = "device_name", nullable = false, length = 100)
    private String deviceName;

    @Column(name = "gps_device_identifier", nullable = false, unique = true, length = 128)
    private String gpsDeviceIdentifier;

    @Column(name = "last_latitude")
    private Double lastLatitude;

    @Column(name = "last_longitude")
    private Double lastLongitude;

    @Column(name = "last_speed")
    private Double lastSpeed;

    @Column(name = "last_accuracy")
    private Double lastAccuracy;

    @Column(name = "last_heading")
    private Double lastHeading = 0.0;

    @Column(name = "last_location_update")
    private Instant lastLocationUpdate;

    public GpsDevice() {}

    public Long getCompanyId() { return companyId; }
    public void setCompanyId(Long companyId) { this.companyId = companyId; }

    public Long getDriverId() { return driverId; }
    public void setDriverId(Long driverId) { this.driverId = driverId; }

    public String getDeviceName() { return deviceName; }
    public void setDeviceName(String deviceName) { this.deviceName = deviceName; }

    public String getGpsDeviceIdentifier() { return gpsDeviceIdentifier; }
    public void setGpsDeviceIdentifier(String gpsDeviceIdentifier) { this.gpsDeviceIdentifier = gpsDeviceIdentifier; }

    public Double getLastLatitude() { return lastLatitude; }
    public void setLastLatitude(Double lastLatitude) { this.lastLatitude = lastLatitude; }

    public Double getLastLongitude() { return lastLongitude; }
    public void setLastLongitude(Double lastLongitude) { this.lastLongitude = lastLongitude; }

    public Double getLastSpeed() { return lastSpeed; }
    public void setLastSpeed(Double lastSpeed) { this.lastSpeed = lastSpeed; }

    public Double getLastAccuracy() { return lastAccuracy; }
    public void setLastAccuracy(Double lastAccuracy) { this.lastAccuracy = lastAccuracy; }

    public Double getLastHeading() { return lastHeading; }
    public void setLastHeading(Double lastHeading) { this.lastHeading = lastHeading; }

    public Instant getLastLocationUpdate() { return lastLocationUpdate; }
    public void setLastLocationUpdate(Instant lastLocationUpdate) { this.lastLocationUpdate = lastLocationUpdate; }
}
