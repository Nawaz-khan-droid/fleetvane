package com.fleetvane.incident.service;

import com.fleetvane.auth.entity.User;
import com.fleetvane.auth.repository.UserRepository;
import com.fleetvane.incident.dto.CreateIncidentRequest;
import com.fleetvane.incident.dto.IncidentReportDto;
import com.fleetvane.incident.entity.IncidentReport;
import com.fleetvane.incident.repository.IncidentReportRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
public class IncidentService {

    private static final Logger log = LoggerFactory.getLogger(IncidentService.class);

    private final IncidentReportRepository incidentRepository;
    private final UserRepository userRepository;
    private final SimpMessagingTemplate ws;

    public IncidentService(IncidentReportRepository incidentRepository) {
        this(incidentRepository, null, null);
    }

    public IncidentService(IncidentReportRepository incidentRepository, UserRepository userRepository) {
        this(incidentRepository, userRepository, null);
    }

    @Autowired
    public IncidentService(IncidentReportRepository incidentRepository,
                           UserRepository userRepository,
                           @Autowired(required = false) SimpMessagingTemplate ws) {
        this.incidentRepository = incidentRepository;
        this.userRepository = userRepository;
        this.ws = ws;
    }

    @Transactional(readOnly = true)
    public Page<IncidentReportDto> getAllIncidents(Pageable pageable, String role, Long userId) {
        Page<IncidentReport> incidents;

        if ("DRIVER".equals(role)) {
            incidents = incidentRepository.findByDriverId(userId, pageable);
        } else if (userRepository != null && userId != null) {
            Long companyId = userRepository.findById(userId).map(User::getCompanyId).orElse(null);
            incidents = companyId != null
                    ? incidentRepository.findByCompanyId(companyId, pageable)
                    : Page.empty(pageable);
        } else {
            incidents = incidentRepository.findAll(pageable);
        }

        Map<Long, User> driversById = Map.of();
        if (userRepository != null && !incidents.isEmpty()) {
            List<Long> driverIds = incidents.getContent().stream()
                    .map(IncidentReport::getDriverId)
                    .filter(Objects::nonNull)
                    .distinct()
                    .toList();
            if (!driverIds.isEmpty()) {
                driversById = userRepository.findAllById(driverIds).stream()
                        .collect(Collectors.toMap(User::getId, Function.identity(), (a, b) -> a));
            }
        }
        Map<Long, User> resolvedDrivers = driversById;
        return incidents.map(inc -> mapToDto(inc, inc.getDriverId() != null ? resolvedDrivers.get(inc.getDriverId()) : null));
    }

    @Transactional
    public IncidentReportDto reportIncident(CreateIncidentRequest request, Long driverId) {
        IncidentReport incident = new IncidentReport();
        incident.setType(request.type());
        incident.setDescription(request.description());
        incident.setLat(request.lat());
        incident.setLng(request.lng());
        incident.setShipmentId(request.shipmentId());
        incident.setDriverId(driverId);

        User driver = (userRepository != null && driverId != null)
                ? userRepository.findById(driverId).orElse(null)
                : null;
        if (driver != null) {
            incident.setCompanyId(driver.getCompanyId());
        }
        incident.setCreatedAt(Instant.now());

        IncidentReport saved = incidentRepository.save(incident);
        IncidentReportDto dto = mapToDto(saved, driver);
        if (ws != null) {
            try {
                if (dto.companyId() != null) {
                    ws.convertAndSend("/topic/company." + dto.companyId() + ".incidents", dto);
                }
                ws.convertAndSend("/topic/fleet.incidents", dto);
            } catch (Exception ex) {
                log.warn("Failed to broadcast incident {} over WebSocket: {}", dto.id(), ex.getMessage());
            }
        }
        return dto;
    }

    private IncidentReportDto mapToDto(IncidentReport incident, User driver) {
        return new IncidentReportDto(
                incident.getId(),
                incident.getType(),
                incident.getDescription(),
                incident.getLat(),
                incident.getLng(),
                incident.getDriverId(),
                driver != null ? driver.getName() : null,
                driver != null ? driver.getEmail() : null,
                incident.getShipmentId(),
                incident.getCompanyId(),
                incident.getCreatedAt()
        );
    }
}
