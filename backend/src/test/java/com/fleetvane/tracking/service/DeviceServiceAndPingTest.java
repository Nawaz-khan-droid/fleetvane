package com.fleetvane.tracking.service;

import com.fleetvane.auth.entity.User;
import com.fleetvane.auth.repository.UserRepository;
import com.fleetvane.driver.entity.DriverProfile;
import com.fleetvane.driver.repository.DriverProfileRepository;
import com.fleetvane.shared.exception.BusinessException;
import com.fleetvane.shipment.repository.ShipmentRepository;
import com.fleetvane.tracking.application.VehiclePersistencePort;
import com.fleetvane.tracking.dto.CreateGpsDeviceRequest;
import com.fleetvane.tracking.entity.GpsDevice;
import com.fleetvane.tracking.repository.GpsDeviceRepository;
import com.fleetvane.tracking.repository.GpsEventRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.messaging.simp.SimpMessagingTemplate;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class DeviceServiceAndPingTest {

    @Mock private GpsDeviceRepository deviceRepository;
    @Mock private UserRepository userRepository;
    @Mock private DriverProfileRepository driverProfileRepository;
    @Mock private VehiclePersistencePort vehiclePersistencePort;
    @Mock private ShipmentRepository shipmentRepository;
    @Mock private GpsEventRepository gpsEventRepository;
    @Mock private SimpMessagingTemplate ws;

    private DeviceService deviceService;
    private GpsPingService gpsPingService;

    @BeforeEach
    void setUp() {
        deviceService = new DeviceService(deviceRepository, userRepository, driverProfileRepository, vehiclePersistencePort);
        gpsPingService = new GpsPingService(
                deviceRepository, driverProfileRepository, shipmentRepository, vehiclePersistencePort, gpsEventRepository, ws);
    }

    @Test
    @DisplayName("DeviceService enforces multi-tenant isolation when linking a driver from another company")
    void createDeviceRejectsCrossTenantDriver() {
        User otherCompanyDriver = new User("other@company.com", "hash", "Other Driver", "DRIVER");
        otherCompanyDriver.setId(55L);
        otherCompanyDriver.setCompanyId(999L);

        when(deviceRepository.existsByGpsDeviceIdentifier("16475675")).thenReturn(false);
        when(userRepository.findById(55L)).thenReturn(Optional.of(otherCompanyDriver));

        BusinessException ex = assertThrows(BusinessException.class, () ->
                deviceService.createDevice(1L, new CreateGpsDeviceRequest("Driver1", "16475675", 55L)));

        assertThat(ex.getStatus()).isEqualTo(HttpStatus.FORBIDDEN);
        verify(deviceRepository, never()).save(any());
    }

    @Test
    @DisplayName("Indoor-safe GPS filter ignores accuracy > 100m, accepts indoor accuracy <= 100m")
    void indoorJitterFilterBoundary() {
        GpsDevice device = new GpsDevice();
        device.setId(10L);
        device.setCompanyId(1L);
        device.setDeviceName("Driver1");
        device.setGpsDeviceIdentifier("16475675");
        device.setDriverId(32L);

        when(deviceRepository.findByGpsDeviceIdentifier("16475675")).thenReturn(Optional.of(device));

        // 150m noisy ping -> rejected
        boolean rejected = gpsPingService.processPing(
                new GpsPingService.PingPayload("16475675", 19.21, 73.16, 0.0, 150.0, 0.0));
        assertThat(rejected).isFalse();
        verify(deviceRepository, never()).save(any());

        // 45m indoor ping -> accepted
        DriverProfile dp = new DriverProfile(32L, "MH-DL-01", 9L, true);
        when(driverProfileRepository.findByUserId(32L)).thenReturn(Optional.of(dp));
        when(vehiclePersistencePort.vehicleExists(9L)).thenReturn(true);
        when(vehiclePersistencePort.getPlateNumber(9L)).thenReturn("MH-01-AB-1234");
        when(vehiclePersistencePort.getStatus(9L)).thenReturn("IN_USE");
        when(shipmentRepository.findTopByVehicleIdAndStatusIn(any(), any())).thenReturn(Optional.empty());

        boolean accepted = gpsPingService.processPing(
                new GpsPingService.PingPayload("16475675", 19.21, 73.16, 5.5, 45.0, 90.0));
        assertThat(accepted).isTrue();
        verify(deviceRepository).save(device);
        verify(vehiclePersistencePort).applyGpsLocation(9L, 19.21, 73.16, 90.0);
        verify(ws).convertAndSend(eq("/topic/fleet.vehicles"), any(Object.class));
    }

    @Test
    @DisplayName("getAllDevices safely lists unlinked GPS devices without NullPointerException when driverId is null")
    void getAllDevicesHandlesUnlinkedDevices() {
        GpsDevice unlinked = new GpsDevice();
        unlinked.setId(77L);
        unlinked.setCompanyId(1L);
        unlinked.setDeviceName("Standalone Sensor");
        unlinked.setGpsDeviceIdentifier("99887766");
        unlinked.setDriverId(null);

        when(deviceRepository.findByCompanyIdOrderByIdDesc(1L)).thenReturn(java.util.List.of(unlinked));

        var result = deviceService.getAllDevices(1L);

        assertThat(result).hasSize(1);
        assertThat(result.get(0).name()).isEqualTo("Standalone Sensor");
        assertThat(result.get(0).driverId()).isNull();
    }
}
