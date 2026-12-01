package com.fleetvane.shipment.service;

import com.fleetvane.auth.entity.User;
import com.fleetvane.auth.repository.UserRepository;
import com.fleetvane.driver.entity.DriverProfile;
import com.fleetvane.driver.repository.DriverProfileRepository;
import com.fleetvane.fleet.adapter.ShipmentVehicleQueryAdapter;
import com.fleetvane.fleet.entity.Vehicle;
import com.fleetvane.fleet.repository.VehicleRepository;
import com.fleetvane.routing.service.OsrmRoutingService;
import com.fleetvane.shared.exception.BusinessException;
import com.fleetvane.shipment.application.ShipmentVehicleQueryPort;
import com.fleetvane.shipment.dto.CreateShipmentRequest;
import com.fleetvane.shipment.dto.ShipmentDto;
import com.fleetvane.shipment.entity.Shipment;
import com.fleetvane.shipment.repository.ShipmentRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.messaging.simp.SimpMessagingTemplate;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ShipmentServiceTest {

    @Mock
    private ShipmentRepository shipmentRepository;

    @Mock
    private SimpMessagingTemplate ws;

    @Mock
    private ShipmentVehicleQueryPort vehicleQueryPort;

    @Mock
    private UserRepository userRepository;

    @Mock
    private DriverProfileRepository driverProfileRepository;

    @Mock
    private OsrmRoutingService osrmRoutingService;

    @InjectMocks
    private ShipmentService shipmentService;

    private Shipment shipment;

    @BeforeEach
    void setUp() {
        shipment = new Shipment();
        shipment.setId(1L);
        shipment.setClientId(100L);
        shipment.setTransportCompanyId(5L);
        shipment.setStatus("REQUESTED");
        shipment.setWeight(450.0);
        shipment.setVolumeM3(4.5);
    }

    @Test
    void testCreateShipment() {
        CreateShipmentRequest request = new CreateShipmentRequest(
                1L, "Origin", 10.0, 20.0, "Dest", 30.0, 40.0, 50.0, 100.0, 80.0, 60.0, null, "General Goods", null
        );

        when(shipmentRepository.save(any(Shipment.class))).thenAnswer(i -> {
            Shipment s = i.getArgument(0);
            s.setId(1L);
            return s;
        });

        ShipmentDto result = shipmentService.createShipment(request, 100L);

        assertNotNull(result);
        assertEquals(1L, result.id());
        assertEquals("REQUESTED", result.status());
        assertEquals(100L, result.clientId());
        verify(shipmentRepository).save(any(Shipment.class));
    }

    @Test
    void testUpdateStatus_StateMachineLogic_Success() {
        // ASSIGNED -> IN_TRANSIT (driver must own the shipment)
        shipment.setStatus("ASSIGNED");
        shipment.setDriverId(200L);
        when(shipmentRepository.findByIdAndDriverId(1L, 200L)).thenReturn(Optional.of(shipment));
        when(shipmentRepository.save(any(Shipment.class))).thenReturn(shipment);

        ShipmentDto result = shipmentService.updateStatus(1L, "IN_TRANSIT", null, "DRIVER", 200L);

        assertEquals("IN_TRANSIT", result.status());
        assertNotNull(shipment.getPickedUpAt());

        // IN_TRANSIT -> DELIVERED
        result = shipmentService.updateStatus(1L, "DELIVERED", null, "DRIVER", 200L);
        assertEquals("DELIVERED", result.status());
        assertNotNull(shipment.getDeliveredAt());
    }

    @Test
    void testUpdateStatus_DriverAuth_Failure() {
        shipment.setStatus("ASSIGNED");
        shipment.setDriverId(200L);
        when(shipmentRepository.findByIdAndDriverId(1L, 999L)).thenReturn(Optional.empty());

        BusinessException exception = assertThrows(BusinessException.class, () -> {
            shipmentService.updateStatus(1L, "IN_TRANSIT", null, "DRIVER", 999L);
        });

        assertEquals(HttpStatus.FORBIDDEN, exception.getStatus());
        assertTrue(exception.getMessage().contains("Access Denied"));
        verify(shipmentRepository, never()).save(any(Shipment.class));
    }

    private void stubDriverAndProfile(Long driverId, Long companyId, Long vehicleId) {
        User driver = new User("driver@fleetvane.com", "hash", "Driver One", "DRIVER");
        driver.setId(driverId);
        driver.setCompanyId(companyId);
        DriverProfile profile = new DriverProfile(driverId, "DL-1", vehicleId, true);
        when(userRepository.findById(driverId)).thenReturn(Optional.of(driver));
        when(driverProfileRepository.findByUserId(driverId)).thenReturn(Optional.of(profile));
    }

    @Test
    void testAssignShipment_SuccessTracksLoadAndMarksVehicleInUse() {
        when(shipmentRepository.findById(1L)).thenReturn(Optional.of(shipment));
        when(vehicleQueryPort.findById(10L)).thenReturn(Optional.of(
                new ShipmentVehicleQueryPort.VehicleData(
                        10L, "MH-01-AA-1111", "TRUCK", "Tata Prima",
                        19.0, 72.8, 0.0, "AVAILABLE", 5L,
                        1000.0, 10.0, 0.0, 0.0
                )
        ));
        when(shipmentRepository.findByVehicleIdAndStatusIn(eq(10L), anyList())).thenReturn(List.of());
        stubDriverAndProfile(200L, 5L, 10L);
        when(shipmentRepository.save(any(Shipment.class))).thenAnswer(inv -> inv.getArgument(0));

        ShipmentDto dto = shipmentService.assignShipment(1L, 10L, 200L, 5L);

        assertEquals("ASSIGNED", dto.status());
        assertEquals(10L, dto.vehicleId());
        assertEquals(200L, dto.driverId());
        verify(vehicleQueryPort).markInUseWithLoad(10L, 450.0, 4.5);
    }

    @Test
    void testAssignShipment_RejectsWeightOverload() {
        shipment.setWeight(1500.0);
        shipment.setVolumeM3(4.0);
        when(shipmentRepository.findById(1L)).thenReturn(Optional.of(shipment));
        when(vehicleQueryPort.findById(10L)).thenReturn(Optional.of(
                new ShipmentVehicleQueryPort.VehicleData(
                        10L, "MH-01-AA-1111", "TRUCK", "Tata Prima",
                        19.0, 72.8, 0.0, "AVAILABLE", 5L,
                        1000.0, 10.0, 0.0, 0.0
                )
        ));
        when(shipmentRepository.findByVehicleIdAndStatusIn(eq(10L), anyList())).thenReturn(List.of());

        BusinessException ex = assertThrows(BusinessException.class,
                () -> shipmentService.assignShipment(1L, 10L, 200L, 5L));

        assertEquals(HttpStatus.BAD_REQUEST, ex.getStatus());
        assertTrue(ex.getMessage().toLowerCase().contains("weight capacity exceeded"));
        verify(vehicleQueryPort, never()).markInUseWithLoad(any(), any(), any());
        verify(shipmentRepository, never()).save(any());
    }

    @Test
    void testAssignShipment_RejectsVolumeOverload() {
        shipment.setWeight(400.0);
        shipment.setVolumeM3(14.0);
        when(shipmentRepository.findById(1L)).thenReturn(Optional.of(shipment));
        when(vehicleQueryPort.findById(10L)).thenReturn(Optional.of(
                new ShipmentVehicleQueryPort.VehicleData(
                        10L, "MH-01-AA-1111", "TRUCK", "Tata Prima",
                        19.0, 72.8, 0.0, "AVAILABLE", 5L,
                        1000.0, 10.0, 0.0, 0.0
                )
        ));
        when(shipmentRepository.findByVehicleIdAndStatusIn(eq(10L), anyList())).thenReturn(List.of());

        BusinessException ex = assertThrows(BusinessException.class,
                () -> shipmentService.assignShipment(1L, 10L, 200L, 5L));

        assertEquals(HttpStatus.BAD_REQUEST, ex.getStatus());
        assertTrue(ex.getMessage().toLowerCase().contains("volume capacity exceeded"));
        verify(vehicleQueryPort, never()).markInUseWithLoad(any(), any(), any());
        verify(shipmentRepository, never()).save(any());
    }

    @Test
    void testAssignShipment_RejectsVehicleAlreadyOnActiveTrip() {
        when(shipmentRepository.findById(1L)).thenReturn(Optional.of(shipment));
        when(vehicleQueryPort.findById(10L)).thenReturn(Optional.of(
                new ShipmentVehicleQueryPort.VehicleData(
                        10L, "MH-01-AA-1111", "TRUCK", "Tata Prima",
                        19.0, 72.8, 0.0, "IN_USE", 5L,
                        1000.0, 10.0, 400.0, 3.0
                )
        ));

        BusinessException ex = assertThrows(BusinessException.class,
                () -> shipmentService.assignShipment(1L, 10L, 200L, 5L));

        assertEquals(HttpStatus.CONFLICT, ex.getStatus());
        verify(vehicleQueryPort, never()).markInUseWithLoad(any(), any(), any());
    }

    @Test
    void testUpdateStatus_DeliveredReleasesVehicleWhenNoRemainingActiveShipments() {
        shipment.setStatus("IN_TRANSIT");
        shipment.setDriverId(200L);
        shipment.setVehicleId(10L);
        when(shipmentRepository.findByIdAndDriverId(1L, 200L)).thenReturn(Optional.of(shipment));
        when(shipmentRepository.save(any(Shipment.class))).thenAnswer(inv -> inv.getArgument(0));
        when(shipmentRepository.findByVehicleIdAndStatusIn(eq(10L), anyList())).thenReturn(List.of());

        ShipmentDto result = shipmentService.updateStatus(1L, "DELIVERED", null, "DRIVER", 200L);

        assertEquals("DELIVERED", result.status());
        verify(vehicleQueryPort).adjustOrReleaseLoad(10L, 450.0, 4.5, true);
    }

    @Test
    void testUpdateStatus_CancelledReleasesVehicleWhenNoRemainingActiveShipments() {
        shipment.setStatus("ASSIGNED");
        shipment.setVehicleId(10L);
        when(shipmentRepository.findById(1L)).thenReturn(Optional.of(shipment));
        when(shipmentRepository.save(any(Shipment.class))).thenAnswer(inv -> inv.getArgument(0));
        when(shipmentRepository.findByVehicleIdAndStatusIn(eq(10L), anyList())).thenReturn(List.of());

        ShipmentDto result = shipmentService.updateStatus(1L, "CANCELLED", null, "MANAGER", 99L, 5L);

        assertEquals("CANCELLED", result.status());
        verify(vehicleQueryPort).adjustOrReleaseLoad(10L, 450.0, 4.5, true);
    }

    @Test
    void testUpdateStatus_DeliveredKeepsVehicleInUseWhenOtherActiveShipmentRemains() {
        shipment.setStatus("IN_TRANSIT");
        shipment.setDriverId(200L);
        shipment.setVehicleId(10L);
        Shipment other = new Shipment();
        other.setId(2L);
        other.setVehicleId(10L);
        other.setStatus("ASSIGNED");

        when(shipmentRepository.findByIdAndDriverId(1L, 200L)).thenReturn(Optional.of(shipment));
        when(shipmentRepository.save(any(Shipment.class))).thenAnswer(inv -> inv.getArgument(0));
        when(shipmentRepository.findByVehicleIdAndStatusIn(eq(10L), anyList())).thenReturn(List.of(other));

        ShipmentDto result = shipmentService.updateStatus(1L, "DELIVERED", null, "DRIVER", 200L);

        assertEquals("DELIVERED", result.status());
        verify(vehicleQueryPort).adjustOrReleaseLoad(10L, 450.0, 4.5, false);
    }

    @Test
    void testVehicleAdapter_AdjustOrReleaseLoadClampsAndResets() {
        VehicleRepository vehicleRepository = mock(VehicleRepository.class);
        ShipmentVehicleQueryAdapter adapter = new ShipmentVehicleQueryAdapter(vehicleRepository);

        Vehicle vehicle = new Vehicle("MH-01-AA-1111", "TRUCK", "Tata Prima", 1000.0, "DIESEL", "IN_USE", 19.0, 72.8, 0.0);
        vehicle.setId(10L);
        vehicle.setCurrentWeightKg(500.0);
        vehicle.setCurrentVolumeM3(6.0);
        when(vehicleRepository.findById(10L)).thenReturn(Optional.of(vehicle));

        // Partial subtraction when another shipment remains: clamps to >= 0
        adapter.adjustOrReleaseLoad(10L, 800.0, 2.5, false);
        assertEquals("IN_USE", vehicle.getStatus());
        assertEquals(0.0, vehicle.getCurrentWeightKg());
        assertEquals(3.5, vehicle.getCurrentVolumeM3());

        // Full release when last shipment completes
        adapter.adjustOrReleaseLoad(10L, 0.0, 3.5, true);
        assertEquals("AVAILABLE", vehicle.getStatus());
        assertEquals(0.0, vehicle.getCurrentWeightKg());
        assertEquals(0.0, vehicle.getCurrentVolumeM3());
    }
}
