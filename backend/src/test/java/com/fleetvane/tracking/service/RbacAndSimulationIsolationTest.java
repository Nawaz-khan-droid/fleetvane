package com.fleetvane.tracking.service;

import com.fleetvane.auth.entity.User;
import com.fleetvane.auth.repository.UserRepository;
import com.fleetvane.driver.entity.DriverProfile;
import com.fleetvane.driver.repository.DriverProfileRepository;
import com.fleetvane.fleet.repository.VehicleRepository;
import com.fleetvane.routing.service.OsrmRoutingService;
import com.fleetvane.shared.entity.Company;
import com.fleetvane.shared.exception.BusinessException;
import com.fleetvane.shared.repository.CompanyRepository;
import com.fleetvane.simulation.controller.SimulationController;
import com.fleetvane.simulation.service.SimulationService;
import com.fleetvane.shipment.entity.Shipment;
import com.fleetvane.shipment.repository.ShipmentRepository;
import com.fleetvane.shipment.service.ShipmentService;
import com.fleetvane.tracking.entity.GpsDevice;
import com.fleetvane.tracking.repository.GpsDeviceRepository;
import com.fleetvane.tracking.repository.GpsEventRepository;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.messaging.simp.SimpMessagingTemplate;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class RbacAndSimulationIsolationTest {

    @Mock private ShipmentRepository shipmentRepository;
    @Mock private SimpMessagingTemplate ws;
    @Mock private UserRepository userRepository;
    @Mock private OsrmRoutingService osrmRoutingService;
    @Mock private DriverProfileRepository driverProfileRepository;
    @Mock private VehicleRepository vehicleRepository;
    @Mock private GpsEventRepository gpsEventRepository;
    @Mock private GpsDeviceRepository gpsDeviceRepository;

    @Test
    @DisplayName("ROLE_CLIENT sees ONLY shipments they created; ROLE_DRIVER sees ONLY shipments assigned to them")
    void clientAndDriverShipmentIsolation() {
        ShipmentService shipmentService = new ShipmentService(
                shipmentRepository, ws, null, userRepository, osrmRoutingService, driverProfileRepository);

        Shipment clientShipment = new Shipment();
        clientShipment.setId(10L);
        clientShipment.setClientId(100L);
        clientShipment.setStatus("REQUESTED");

        when(shipmentRepository.findByClientId(100L, PageRequest.of(0, 10)))
                .thenReturn(new PageImpl<>(List.of(clientShipment)));
        when(shipmentRepository.findByDriverId(200L, PageRequest.of(0, 10)))
                .thenReturn(Page.empty());

        var clientPage = shipmentService.getAllShipments(
                PageRequest.of(0, 10), null, null, null, "ROLE_CLIENT", 100L, 2L);
        assertThat(clientPage.getTotalElements()).isEqualTo(1);
        verify(shipmentRepository).findByClientId(100L, PageRequest.of(0, 10));

        var driverPage = shipmentService.getAllShipments(
                PageRequest.of(0, 10), null, null, null, "ROLE_DRIVER", 200L, 1L);
        assertThat(driverPage.getTotalElements()).isZero();
        verify(shipmentRepository).findByDriverId(200L, PageRequest.of(0, 10));
    }

    @Test
    @DisplayName("Cross-tenant Manager cannot access another company's shipment")
    void managerCrossTenantForbidden() {
        ShipmentService shipmentService = new ShipmentService(
                shipmentRepository, ws, null, userRepository, osrmRoutingService, driverProfileRepository);

        Shipment otherCompanyShipment = new Shipment();
        otherCompanyShipment.setId(55L);
        otherCompanyShipment.setTransportCompanyId(99L);

        when(shipmentRepository.findById(55L)).thenReturn(Optional.of(otherCompanyShipment));

        BusinessException ex = assertThrows(BusinessException.class, () ->
                shipmentService.getShipmentById(55L, "ROLE_MANAGER", 10L, 1L));
        assertThat(ex.getStatus()).isEqualTo(HttpStatus.FORBIDDEN);
    }

    @Test
    @DisplayName("SimulationService skips any vehicle/driver that has a real gpsDeviceIdentifier or recent ping")
    void simulationSkipsRealPhoneTrackedVehicles() {
        com.fleetvane.simulation.service.SimulationService simService =
                new com.fleetvane.simulation.service.SimulationService(
                        vehicleRepository, userRepository, shipmentRepository,
                        gpsEventRepository, osrmRoutingService, ws,
                        gpsDeviceRepository, driverProfileRepository);

        DriverProfile profile = new DriverProfile(32L, "MH-DL-01", 9L, true);
        GpsDevice realDevice = new GpsDevice();
        realDevice.setDriverId(32L);
        realDevice.setGpsDeviceIdentifier("16475675");
        realDevice.setLastLocationUpdate(Instant.now());

        when(driverProfileRepository.findAll()).thenReturn(List.of(profile));
        when(gpsDeviceRepository.findByDriverId(32L)).thenReturn(Optional.of(realDevice));

        assertThat(simService.isRealPhoneTracked(9L, null)).isTrue();
        assertThat(simService.isRealPhoneTracked(999L, null)).isFalse();
    }

    @Test
    @DisplayName("SimulationController restricts simulation strictly to demo accounts (isDemo=true)")
    void simulationControllerBlocksRealAccounts() {
        SimulationService simService = mock(SimulationService.class);
        CompanyRepository companyRepository = mock(CompanyRepository.class);
        SimulationController controller = new SimulationController(simService, userRepository, companyRepository);

        User realUser = new User("real@company.com", "hash", "Real Manager", "MANAGER");
        realUser.setId(50L);
        realUser.setCompanyId(500L);
        realUser.setDemo(false);

        Company realCompany = new Company("Real Logistics", "TRANSPORT");
        realCompany.setId(500L);
        realCompany.setDemo(false);

        when(userRepository.findById(50L)).thenReturn(Optional.of(realUser));
        when(companyRepository.findById(500L)).thenReturn(Optional.of(realCompany));

        var auth = new org.springframework.security.authentication.UsernamePasswordAuthenticationToken("50", null);

        BusinessException ex = assertThrows(BusinessException.class, () ->
                controller.control(java.util.Map.of("action", "start"), auth));
        assertThat(ex.getStatus()).isEqualTo(HttpStatus.FORBIDDEN);
        verifyNoInteractions(simService);
    }
}
