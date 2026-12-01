package com.fleetvane.routing.controller;

import com.fleetvane.routing.dto.RouteCorridorResponse;
import com.fleetvane.routing.service.RoadRouteService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/routes")
public class RoadRouteController {

    private final RoadRouteService roadRouteService;

    public RoadRouteController(RoadRouteService roadRouteService) {
        this.roadRouteService = roadRouteService;
    }

    @GetMapping("/corridor")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<RouteCorridorResponse> getRouteCorridor(
            @RequestParam double pickupLat,
            @RequestParam double pickupLon,
            @RequestParam double deliveryLat,
            @RequestParam double deliveryLon,
            @RequestParam(defaultValue = "false") boolean preferTraffic) {
        return ResponseEntity.ok(
                roadRouteService.getRouteCorridor(pickupLat, pickupLon, deliveryLat, deliveryLon, preferTraffic)
        );
    }
}
