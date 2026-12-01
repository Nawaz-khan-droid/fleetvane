package com.fleetvane.simulation.controller;

import com.fleetvane.auth.entity.User;
import com.fleetvane.auth.repository.UserRepository;
import com.fleetvane.shared.entity.Company;
import com.fleetvane.shared.exception.BusinessException;
import com.fleetvane.shared.repository.CompanyRepository;
import com.fleetvane.simulation.service.SimulationService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/simulation")
@PreAuthorize("hasAnyAuthority('MANAGER', 'ADMIN', 'DRIVER', 'ROLE_MANAGER', 'ROLE_ADMIN', 'ROLE_DRIVER')")
public class SimulationController {

    private final SimulationService simulationService;
    private final UserRepository userRepository;
    private final CompanyRepository companyRepository;

    public SimulationController(SimulationService simulationService,
                                UserRepository userRepository,
                                CompanyRepository companyRepository) {
        this.simulationService = simulationService;
        this.userRepository = userRepository;
        this.companyRepository = companyRepository;
    }

    private void requireDemoAccount(Authentication authentication) {
        if (authentication == null || authentication.getName() == null) {
            throw new BusinessException("Authentication required", HttpStatus.UNAUTHORIZED);
        }
        Long userId = Long.parseLong(authentication.getName());
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new BusinessException("Account not found", HttpStatus.UNAUTHORIZED));

        boolean demo = user.isDemo();
        if (!demo && user.getCompanyId() != null) {
            demo = companyRepository.findById(user.getCompanyId())
                    .map(Company::isDemo)
                    .orElse(false);
        }
        if (!demo) {
            throw new BusinessException("Simulation is only available for demo accounts", HttpStatus.FORBIDDEN);
        }
    }

    /**
     * Unified lifecycle endpoint consumed by Demo Manager/Driver dashboards:
     * {"action":"start"}  -> seeds in-memory fleet (once) + begins periodic movement ticks
     * {"action":"stop"}   -> halts movement & clears simulated fleet
     * {"action":"status"} -> reports current running state
     */
    @PostMapping
    public ResponseEntity<Map<String, Object>> control(
            @RequestBody(required = false) Map<String, String> body,
            Authentication authentication) {
        requireDemoAccount(authentication);
        String action = body == null ? null : body.get("action");
        switch (action == null ? "" : action.toLowerCase()) {
            case "start" -> {
                simulationService.start();
                return ResponseEntity.ok(Map.of(
                        "running", true,
                        "message", "Simulation started",
                        "vehicles", simulationService.getSimulatedVehicles()
                ));
            }
            case "stop" -> {
                simulationService.stop();
                return ResponseEntity.ok(Map.of(
                        "running", false,
                        "message", "Simulation stopped"
                ));
            }
            case "status" -> {
                return ResponseEntity.ok(Map.of(
                        "running", simulationService.isRunning(),
                        "message", "Simulation running: " + simulationService.isRunning()
                ));
            }
            default -> {
                return ResponseEntity.badRequest().body(Map.of(
                        "error", "Unknown action. Use start | stop | status."
                ));
            }
        }
    }

    @GetMapping("/vehicles")
    public List<SimulationService.SimulatedVehicleDto> getSimulatedVehicles(Authentication authentication) {
        requireDemoAccount(authentication);
        return simulationService.getSimulatedVehicles();
    }

    @GetMapping("/status")
    public Map<String, Object> getStatus(Authentication authentication) {
        requireDemoAccount(authentication);
        return Map.of("running", simulationService.isRunning());
    }

    @PostMapping("/seed")
    public ResponseEntity<String> seedDemoData(Authentication authentication) {
        requireDemoAccount(authentication);
        int created = simulationService.seedDemoData();
        return ResponseEntity.ok("In-memory simulation fleet seeded: " + created + " vehicles created");
    }

    @PostMapping("/move")
    public ResponseEntity<String> advanceVehicles(Authentication authentication) {
        requireDemoAccount(authentication);
        int moved = simulationService.advanceVehicles();
        return ResponseEntity.ok("Simulated vehicles advanced: " + moved + " moved");
    }
}
