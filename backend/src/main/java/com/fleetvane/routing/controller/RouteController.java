package com.fleetvane.routing.controller;

import com.fleetvane.routing.dto.CreateOptimizationJobRequest;
import com.fleetvane.routing.dto.OptimizationJobDto;
import com.fleetvane.routing.dto.RouteSolutionResponse;
import com.fleetvane.routing.service.RouteSolverService;
import com.fleetvane.shared.exception.BusinessException;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/api/routes/optimization-jobs")
public class RouteController {

    private final RouteSolverService routeSolverService;
    private final com.fleetvane.auth.repository.UserRepository userRepository;

    @org.springframework.beans.factory.annotation.Autowired
    public RouteController(RouteSolverService routeSolverService,
                           com.fleetvane.auth.repository.UserRepository userRepository) {
        this.routeSolverService = routeSolverService;
        this.userRepository = userRepository;
    }

    public RouteController(RouteSolverService routeSolverService) {
        this(routeSolverService, null);
    }

    @PostMapping
    @PreAuthorize("hasAnyAuthority('ADMIN', 'ROLE_ADMIN', 'MANAGER', 'ROLE_MANAGER')")
    public RouteSolutionResponse solveNow(@Valid @RequestBody CreateOptimizationJobRequest request,
                                          Authentication authentication) {
        Long userId = extractUserId(authentication);
        Long companyId = resolveCompanyId(userId);
        return routeSolverService.solveSync(request, userId, companyId);
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyAuthority('ADMIN', 'ROLE_ADMIN', 'MANAGER', 'ROLE_MANAGER')")
    public OptimizationJobDto getJobStatus(@PathVariable UUID id, Authentication authentication) {
        OptimizationJobDto dto = routeSolverService.getJobStatus(id);
        Long userId = extractUserId(authentication);
        if (dto.requestedBy() != null && !userId.equals(dto.requestedBy())) {
            Long callerCompany = resolveCompanyId(userId);
            Long ownerCompany = resolveCompanyId(dto.requestedBy());
            if (callerCompany == null || !callerCompany.equals(ownerCompany)) {
                throw new BusinessException("Access Denied: Optimization job belongs to another company", HttpStatus.FORBIDDEN);
            }
        }
        return dto;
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
}
