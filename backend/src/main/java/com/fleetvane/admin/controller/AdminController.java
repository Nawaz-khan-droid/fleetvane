package com.fleetvane.admin.controller;

import com.fleetvane.admin.dto.AdminDtos.*;
import com.fleetvane.admin.service.AdminService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasAnyAuthority('ADMIN', 'ROLE_ADMIN')")
public class AdminController {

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

    @PatchMapping("/companies/{companyId}/limits")
    public ResponseEntity<AdminCompanyQuotaDto> updateCompanyLimits(
            @PathVariable Long companyId,
            @Valid @RequestBody UpdateCompanyLimitsRequest request) {
        return ResponseEntity.ok(adminService.updateCompanyLimits(companyId, request));
    }
}
