package com.fleetvane.admin.controller;

import com.fleetvane.admin.dto.AdminDtos.*;
import com.fleetvane.admin.service.AdminService;
import jakarta.validation.Valid;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasAnyAuthority('ADMIN', 'ROLE_ADMIN')")
public class AdminController {

    private static final Logger log = LoggerFactory.getLogger(AdminController.class);

    private final AdminService adminService;

    public AdminController(AdminService adminService) {
        this.adminService = adminService;
    }

    @GetMapping("/overview")
    public ResponseEntity<AdminOverviewDto> getOverview() {
        return ResponseEntity.ok(adminService.getOverview());
    }

    @GetMapping("/directory")
    public ResponseEntity<AdminDirectoryPageDto> getDirectory(
            @RequestParam(required = false, defaultValue = "") String search,
            @RequestParam(required = false, defaultValue = "ALL") String role,
            @RequestParam(required = false, defaultValue = "0") int page,
            @RequestParam(required = false, defaultValue = "20") int limit) {
        return ResponseEntity.ok(adminService.getDirectory(search, role, page, limit));
    }

    @GetMapping("/companies/{companyId}/details")
    public ResponseEntity<AdminCompanyDetailsDto> getCompanyDetails(@PathVariable Long companyId) {
        return ResponseEntity.ok(adminService.getCompanyDetails(companyId));
    }

    @GetMapping("/clients/{clientId}/details")
    public ResponseEntity<AdminClientDetailsDto> getClientDetails(@PathVariable Long clientId) {
        return ResponseEntity.ok(adminService.getClientDetails(clientId));
    }

    @GetMapping("/telemetry")
    public ResponseEntity<List<AdminPlatformDeviceDto>> getPlatformDevices() {
        return ResponseEntity.ok(adminService.getPlatformDevices());
    }

    @PatchMapping("/companies/{companyId}/limits")
    public ResponseEntity<AdminCompanyQuotaDto> updateCompanyLimits(
            @PathVariable Long companyId,
            @Valid @RequestBody UpdateCompanyLimitsRequest request) {
        return ResponseEntity.ok(adminService.updateCompanyLimits(companyId, request));
    }

    @DeleteMapping("/users/{userId}")
    public ResponseEntity<Map<String, Object>> deleteUser(
            @PathVariable Long userId,
            Authentication authentication) {
        Long actingAdminId = null;
        if (authentication != null && authentication.getName() != null) {
            try {
                actingAdminId = Long.parseLong(authentication.getName());
            } catch (NumberFormatException ex) {
                log.debug("Could not parse acting admin ID from principal '{}'", authentication.getName());
            }
        }
        adminService.deleteUser(userId, actingAdminId);
        return ResponseEntity.ok(Map.of("deleted", true, "userId", userId));
    }
}
