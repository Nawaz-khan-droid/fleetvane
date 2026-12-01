package com.fleetvane.driver.controller;

import com.fleetvane.driver.dto.CreateDriverProfileRequest;
import com.fleetvane.driver.dto.DriverProfileDto;
import com.fleetvane.driver.service.DriverService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/drivers")
@RequiredArgsConstructor
public class DriverController {

    private final DriverService driverService;
    private final com.fleetvane.driver.shift.DriverShiftService shiftService;

    private Long getCurrentCompanyId() {
        String userIdStr = org.springframework.security.core.context.SecurityContextHolder.getContext().getAuthentication().getName();
        return driverService.getUserRepository().findById(Long.parseLong(userIdStr)).map(com.fleetvane.auth.entity.User::getCompanyId).orElse(null);
    }

    @GetMapping("")
    @PreAuthorize("hasAnyAuthority('MANAGER', 'ADMIN', 'ROLE_MANAGER', 'ROLE_ADMIN')")
    public Page<DriverProfileDto> getAllDrivers(Pageable pageable) {
        return driverService.getAllDrivers(getCurrentCompanyId(), pageable);
    }

    @GetMapping("/me")
    @PreAuthorize("hasAnyAuthority('DRIVER', 'ROLE_DRIVER')")
    public DriverProfileDto getMyProfile(Authentication authentication) {
        return driverService.getProfileByUserId(authenticatedUserId(authentication));
    }

    @GetMapping("/{userId}")
    @PreAuthorize("hasAnyAuthority('MANAGER', 'ADMIN', 'DRIVER', 'ROLE_MANAGER', 'ROLE_ADMIN', 'ROLE_DRIVER')")
    public DriverProfileDto getProfileByUserId(@PathVariable Long userId, Authentication authentication) {
        boolean isDriver = authentication.getAuthorities().stream()
                .anyMatch(a -> "DRIVER".equals(a.getAuthority()) || "ROLE_DRIVER".equals(a.getAuthority()));
        if (isDriver && !authenticatedUserId(authentication).equals(userId)) {
            throw new com.fleetvane.shared.exception.BusinessException("Access Denied", org.springframework.http.HttpStatus.FORBIDDEN);
        }
        return driverService.getProfileByUserIdScoped(userId, isDriver ? null : getCurrentCompanyId());
    }

    @PostMapping("/{userId}")
    @PreAuthorize("hasAnyAuthority('MANAGER', 'ADMIN', 'ROLE_MANAGER', 'ROLE_ADMIN')")
    public DriverProfileDto createProfile(@PathVariable Long userId, @Valid @RequestBody CreateDriverProfileRequest request) {
        return driverService.createProfile(userId, request, getCurrentCompanyId());
    }

    @PutMapping("/me/availability")
    @PreAuthorize("hasAnyAuthority('DRIVER', 'ROLE_DRIVER')")
    public DriverProfileDto toggleAvailability(Authentication authentication) {
        return driverService.toggleAvailability(authenticatedUserId(authentication));
    }

    @DeleteMapping("/{userId}")
    @PreAuthorize("hasAnyAuthority('MANAGER', 'ADMIN', 'ROLE_MANAGER', 'ROLE_ADMIN')")
    public org.springframework.http.ResponseEntity<Void> deleteDriver(@PathVariable Long userId) {
        driverService.deleteDriver(userId, getCurrentCompanyId());
        return org.springframework.http.ResponseEntity.noContent().build();
    }

    @PostMapping("/me/shift/start")
    @PreAuthorize("hasAnyAuthority('DRIVER', 'ROLE_DRIVER')")
    public com.fleetvane.driver.shift.DriverShift startShift(Authentication authentication, @RequestParam Long vehicleId) {
        return shiftService.startShift(authenticatedUserId(authentication), vehicleId);
    }

    @PostMapping("/me/shift/end")
    @PreAuthorize("hasAnyAuthority('DRIVER', 'ROLE_DRIVER')")
    public com.fleetvane.driver.shift.DriverShift endShift(Authentication authentication) {
        return shiftService.endShift(authenticatedUserId(authentication));
    }

    private Long authenticatedUserId(Authentication authentication) {
        try {
            return Long.valueOf(authentication.getName());
        } catch (NumberFormatException ex) {
            throw new org.springframework.web.server.ResponseStatusException(
                    org.springframework.http.HttpStatus.UNAUTHORIZED,
                    "Authentication must use user ID as principal name");
        }
    }
}
