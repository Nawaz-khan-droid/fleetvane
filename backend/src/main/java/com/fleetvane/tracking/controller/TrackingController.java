package com.fleetvane.tracking.controller;

import com.fleetvane.shared.exception.BusinessException;
import com.fleetvane.tracking.dto.LocationUpdateRequest;
import com.fleetvane.tracking.entity.GpsEvent;
import com.fleetvane.tracking.service.TrackingService;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/tracking")
public class TrackingController {

    private final TrackingService trackingService;
    private final com.fleetvane.auth.repository.UserRepository userRepository;

    @org.springframework.beans.factory.annotation.Autowired
    public TrackingController(TrackingService trackingService,
                              com.fleetvane.auth.repository.UserRepository userRepository) {
        this.trackingService = trackingService;
        this.userRepository = userRepository;
    }

    public TrackingController(TrackingService trackingService) {
        this(trackingService, null);
    }

    @PutMapping("/vehicles/{id}/location")
    @PreAuthorize("hasAnyRole('DRIVER', 'MANAGER', 'ADMIN')")
    public ResponseEntity<Void> updateLocation(
            @PathVariable Long id,
            @Valid @RequestBody LocationUpdateRequest request,
            Authentication authentication) {
        Long userId = extractUserId(authentication);
        String role = extractRole(authentication);
        Long companyId = resolveCompanyId(userId);
        trackingService.updateVehicleLocation(id, request, role, userId, companyId);
        return ResponseEntity.ok().build();
    }

    @GetMapping("/vehicles/{id}/history")
    @PreAuthorize("hasAnyRole('DRIVER', 'MANAGER', 'ADMIN')")
    public ResponseEntity<Page<GpsEvent>> getVehicleHistory(
            @PathVariable Long id,
            Pageable pageable,
            Authentication authentication) {
        Long userId = extractUserId(authentication);
        String role = extractRole(authentication);
        Long companyId = resolveCompanyId(userId);
        return ResponseEntity.ok(trackingService.getVehicleHistory(id, pageable, role, userId, companyId));
    }

    private Long resolveCompanyId(Long userId) {
        if (userRepository == null || userId == null) return null;
        return userRepository.findById(userId).map(com.fleetvane.auth.entity.User::getCompanyId).orElse(null);
    }

    private Long extractUserId(Authentication authentication) {
        try {
            return Long.parseLong(authentication.getName());
        } catch (NumberFormatException e) {
            throw new BusinessException("Authentication must use user ID as principal name", HttpStatus.UNAUTHORIZED);
        }
    }

    private String extractRole(Authentication authentication) {
        for (GrantedAuthority authority : authentication.getAuthorities()) {
            if (authority.getAuthority().startsWith("ROLE_")) {
                return authority.getAuthority().substring(5);
            }
        }
        return "DRIVER";
    }
}