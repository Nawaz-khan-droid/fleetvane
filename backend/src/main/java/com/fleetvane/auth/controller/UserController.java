package com.fleetvane.auth.controller;

import com.fleetvane.auth.dto.AuthResponse;
import com.fleetvane.auth.dto.SignupRequest;
import com.fleetvane.auth.service.AuthService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/users")
public class UserController {

    private final AuthService authService;
    private final com.fleetvane.auth.repository.UserRepository userRepository;

    public UserController(AuthService authService, com.fleetvane.auth.repository.UserRepository userRepository) {
        this.authService = authService;
        this.userRepository = userRepository;
    }

    @PostMapping
    @PreAuthorize("hasAnyAuthority('ADMIN', 'ROLE_ADMIN', 'MANAGER', 'ROLE_MANAGER')")
    public ResponseEntity<AuthResponse> createUser(
            @Valid @RequestBody SignupRequest request,
            org.springframework.security.core.Authentication authentication) {
        
        String targetRole = (request.role() != null && !request.role().isBlank()) ? request.role().toUpperCase() : "CLIENT";

        // Sole Admin RBAC: no endpoint may create additional ADMIN accounts
        if ("ADMIN".equals(targetRole)) {
            throw new com.fleetvane.shared.exception.BusinessException(
                    "Forbidden: Sole Admin policy prohibits creating additional ADMIN accounts.",
                    org.springframework.http.HttpStatus.FORBIDDEN
            );
        }

        boolean isAdmin = authentication.getAuthorities().stream()
                .anyMatch(a -> a.getAuthority().equals("ADMIN") || a.getAuthority().equals("ROLE_ADMIN"));

        // MANAGER is strictly forbidden from creating ADMIN or MANAGER accounts
        if (!isAdmin && "MANAGER".equals(targetRole)) {
            throw new com.fleetvane.shared.exception.BusinessException(
                    "Forbidden: Managers cannot create MANAGER accounts.",
                    org.springframework.http.HttpStatus.FORBIDDEN
            );
        }

        Long currentUserId = Long.parseLong(authentication.getName());
        Long companyId = userRepository.findById(currentUserId)
                .map(com.fleetvane.auth.entity.User::getCompanyId)
                .orElse(currentUserId); // fallback to self if admin

        AuthResponse response = authService.provisionUser(request, targetRole, companyId);
        return ResponseEntity.ok(response);
    }
}
