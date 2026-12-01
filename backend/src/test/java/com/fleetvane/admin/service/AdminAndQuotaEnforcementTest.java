package com.fleetvane.admin.service;

import com.fleetvane.admin.dto.AdminDtos.*;
import com.fleetvane.auth.dto.CompleteOnboardingRequest;
import com.fleetvane.auth.dto.SignupRequest;
import com.fleetvane.auth.entity.User;
import com.fleetvane.auth.repository.RefreshTokenRepository;
import com.fleetvane.auth.repository.UserRepository;
import com.fleetvane.auth.service.AuthService;
import com.fleetvane.auth.service.JwtService;
import com.fleetvane.driver.repository.DriverProfileRepository;
import com.fleetvane.fleet.dto.CreateVehicleRequest;
import com.fleetvane.fleet.repository.DepotRepository;
import com.fleetvane.fleet.repository.VehicleRepository;
import com.fleetvane.fleet.service.VehicleService;
import com.fleetvane.shared.entity.Company;
import com.fleetvane.shared.exception.BusinessException;
import com.fleetvane.shared.repository.CompanyRepository;
import com.fleetvane.tracking.application.VehiclePersistencePort;
import com.fleetvane.tracking.dto.CreateGpsDeviceRequest;
import com.fleetvane.tracking.repository.GpsDeviceRepository;
import com.fleetvane.tracking.service.DeviceService;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AdminAndQuotaEnforcementTest {

    @Mock private UserRepository userRepository;
    @Mock private RefreshTokenRepository refreshTokenRepository;
    @Mock private PasswordEncoder passwordEncoder;
    @Mock private JwtService jwtService;
    @Mock private CompanyRepository companyRepository;
    @Mock private VehicleRepository vehicleRepository;
    @Mock private DepotRepository depotRepository;
    @Mock private DriverProfileRepository driverProfileRepository;
    @Mock private GpsDeviceRepository gpsDeviceRepository;
    @Mock private VehiclePersistencePort vehiclePersistencePort;
    @Mock private JdbcTemplate jdbcTemplate;

    @Test
    @DisplayName("Sole Admin RBAC: signup strictly rejects client-supplied ADMIN role even on empty DB")
    void signupRejectsAdminRoleEvenWhenDatabaseEmpty() {
        AuthService authService = new AuthService(userRepository, refreshTokenRepository, passwordEncoder, jwtService, companyRepository, 86400000L);
        when(userRepository.findByEmail("rogue@example.com")).thenReturn(Optional.empty());

        BusinessException ex = assertThrows(BusinessException.class, () ->
                authService.signup(new SignupRequest("Rogue", "rogue@example.com", "Secret123!", "ADMIN")));

        assertEquals(HttpStatus.FORBIDDEN, ex.getStatus());
        verify(userRepository, never()).save(any());
    }

    @Test
    @DisplayName("AuthService.completeOnboarding fails fast when CompanyRepository is missing instead of generating a UUID companyId")
    void completeOnboardingFailsFastWithoutCompanyRepository() {
        AuthService authServiceWithoutRepo = new AuthService(userRepository, refreshTokenRepository, passwordEncoder, jwtService, 86400000L);
        User user = new User("mgr@example.com", "hash", "Manager", "CLIENT");
        user.setId(50L);
        when(userRepository.findById(50L)).thenReturn(Optional.of(user));

        assertThrows(IllegalStateException.class, () ->
                authServiceWithoutRepo.completeOnboarding(50L, new CompleteOnboardingRequest("MANAGER", "Acme Transport", "9999999999", "1-5", "Logistics")));
    }

    @Test
    @DisplayName("VehicleService enforces dynamic company maxVehicles limit")
    void vehicleServiceEnforcesDynamicLimit() {
        Company company = new Company("Acme Transport", "TRANSPORT");
        company.setId(10L);
        company.setMaxVehicles(20);
        when(companyRepository.findById(10L)).thenReturn(Optional.of(company));
        when(vehicleRepository.countByCompanyId(10L)).thenReturn(20L);

        VehicleService vehicleService = new VehicleService(vehicleRepository, depotRepository, driverProfileRepository, companyRepository);

        BusinessException ex = assertThrows(BusinessException.class, () ->
                vehicleService.createVehicle(10L, new CreateVehicleRequest("MH-01-XX-1111", "TRUCK", "Tata", 5000.0, "DIESEL", null, 19.07, 72.87)));

        assertEquals(HttpStatus.BAD_REQUEST, ex.getStatus());
        assertTrue(ex.getMessage().contains("Maximum 20 vehicles allowed"));
        verify(vehicleRepository, never()).save(any());
    }

    @Test
    @DisplayName("DeviceService enforces dynamic company maxDevices limit")
    void deviceServiceEnforcesDynamicLimit() {
        Company company = new Company("Acme Transport", "TRANSPORT");
        company.setId(10L);
        company.setMaxDevices(5);
        when(companyRepository.findById(10L)).thenReturn(Optional.of(company));
        when(deviceRepositoryCount()).thenReturn(5L);

        DeviceService deviceService = new DeviceService(gpsDeviceRepository, userRepository, driverProfileRepository, vehiclePersistencePort, companyRepository);

        BusinessException ex = assertThrows(BusinessException.class, () ->
                deviceService.createDevice(10L, new CreateGpsDeviceRequest("Phone 6", "12345678", null)));

        assertEquals(HttpStatus.BAD_REQUEST, ex.getStatus());
        assertTrue(ex.getMessage().contains("Maximum 5 devices allowed"));
    }

    private long deviceRepositoryCount() {
        return gpsDeviceRepository.countByCompanyId(10L);
    }

    @Test
    @DisplayName("AdminService rejects setting limits below current active counts")
    void updateCompanyLimitsRejectsBelowCurrentUsage() {
        Company company = new Company("Acme Transport", "TRANSPORT");
        company.setId(10L);
        company.setMaxVehicles(20);
        company.setMaxDrivers(20);
        company.setMaxDevices(20);

        when(companyRepository.findById(10L)).thenReturn(Optional.of(company));
        when(vehicleRepository.countByCompanyId(10L)).thenReturn(6L);
        when(userRepository.countByCompanyIdAndRole(10L, "DRIVER")).thenReturn(4L);
        when(gpsDeviceRepository.countByCompanyId(10L)).thenReturn(3L);

        AdminService adminService = new AdminService(companyRepository, userRepository, vehicleRepository, driverProfileRepository, gpsDeviceRepository, refreshTokenRepository, jdbcTemplate);

        BusinessException ex = assertThrows(BusinessException.class, () ->
                adminService.updateCompanyLimits(10L, new UpdateCompanyLimitsRequest(5, 10, 10)));

        assertEquals(HttpStatus.BAD_REQUEST, ex.getStatus());
        assertTrue(ex.getMessage().contains("6 active vehicles"));
        verify(companyRepository, never()).save(any());
    }

    @Test
    @DisplayName("AdminService.deleteUser blocks deleting ADMIN or self-account and deletes non-admin cleanly")
    void deleteUserEnforcesAdminProtection() {
        AdminService adminService = new AdminService(companyRepository, userRepository, vehicleRepository, driverProfileRepository, gpsDeviceRepository, refreshTokenRepository, jdbcTemplate);

        User adminUser = new User("admin@fleetvane.com", "hash", "Admin", "ADMIN");
        adminUser.setId(7L);
        when(userRepository.findById(7L)).thenReturn(Optional.of(adminUser));

        BusinessException adminEx = assertThrows(BusinessException.class, () -> adminService.deleteUser(7L, 99L));
        assertEquals(HttpStatus.FORBIDDEN, adminEx.getStatus());

        BusinessException selfEx = assertThrows(BusinessException.class, () -> adminService.deleteUser(99L, 99L));
        assertEquals(HttpStatus.BAD_REQUEST, selfEx.getStatus());

        User clientUser = new User("client@example.com", "hash", "Client", "CLIENT");
        clientUser.setId(46L);
        when(userRepository.findById(46L)).thenReturn(Optional.of(clientUser));
        adminService.deleteUser(46L, 7L);
        verify(userRepository).delete(clientUser);
    }
}
