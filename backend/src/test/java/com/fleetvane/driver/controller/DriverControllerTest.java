package com.fleetvane.driver.controller;

import com.fleetvane.driver.service.DriverService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;

import static org.mockito.Mockito.verify;

@ExtendWith(MockitoExtension.class)
class DriverControllerTest {

    @Mock private DriverService driverService;

    private Authentication driverAuthentication() {
        return new UsernamePasswordAuthenticationToken("42", null);
    }

    @Test
    void availabilityUsesAuthenticatedDriversIdentity() {
        DriverController controller = new DriverController(driverService);

        controller.toggleAvailability(driverAuthentication());

        verify(driverService).toggleAvailability(42L);
    }
}
