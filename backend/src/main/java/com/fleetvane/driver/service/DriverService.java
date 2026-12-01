package com.fleetvane.driver.service;

import com.fleetvane.auth.entity.User;
import com.fleetvane.auth.repository.UserRepository;
import com.fleetvane.driver.dto.CreateDriverProfileRequest;
import com.fleetvane.driver.dto.DriverProfileDto;
import com.fleetvane.driver.entity.DriverProfile;
import com.fleetvane.driver.repository.DriverProfileRepository;
import com.fleetvane.shared.entity.Company;
import com.fleetvane.shared.exception.BusinessException;
import com.fleetvane.shared.exception.ResourceNotFoundException;
import com.fleetvane.shared.repository.CompanyRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
public class DriverService {

    private static final int DEFAULT_MAX_DRIVERS = 20;

    private final DriverProfileRepository driverProfileRepository;
    private final UserRepository userRepository;
    private final CompanyRepository companyRepository;

    @Autowired(required = false)
    private org.springframework.jdbc.core.JdbcTemplate jdbcTemplate;

    @Autowired
    public DriverService(DriverProfileRepository driverProfileRepository,
                         UserRepository userRepository,
                         CompanyRepository companyRepository) {
        this.driverProfileRepository = driverProfileRepository;
        this.userRepository = userRepository;
        this.companyRepository = companyRepository;
    }

    public DriverService(DriverProfileRepository driverProfileRepository, UserRepository userRepository) {
        this(driverProfileRepository, userRepository, null);
    }

    @Transactional(readOnly = true)
    public DriverProfileDto getProfileByUserId(Long userId) {
        return getProfileByUserIdScoped(userId, null);
    }

    @Transactional(readOnly = true)
    public DriverProfileDto getProfileByUserIdScoped(Long userId, Long callerCompanyId) {
        DriverProfile profile = driverProfileRepository.findByUserId(userId)
                .orElseThrow(() -> new ResourceNotFoundException("DriverProfile", "userId", userId));
        if (callerCompanyId != null) {
            User driver = userRepository.findById(userId).orElse(null);
            if (driver == null || !callerCompanyId.equals(driver.getCompanyId())) {
                throw new BusinessException("Access Denied: Driver belongs to another company", HttpStatus.FORBIDDEN);
            }
        }
        return mapToDto(profile, null);
    }

    public UserRepository getUserRepository() {
        return userRepository;
    }

    @Transactional(readOnly = true)
    public Page<DriverProfileDto> getAllDrivers(Long companyId, Pageable pageable) {
        if (companyId == null) {
            return Page.empty(pageable);
        }
        Page<DriverProfile> profiles = driverProfileRepository.findByCompanyId(companyId, pageable);

        
        // Batch-fetch all users in ONE query instead of N+1
        List<Long> userIds = profiles.getContent().stream()
                .map(DriverProfile::getUserId)
                .collect(Collectors.toList());
        Map<Long, User> usersById = userRepository.findAllById(userIds).stream()
                .collect(Collectors.toMap(User::getId, u -> u));
        
        return profiles.map(profile -> mapToDto(profile, usersById));
    }

    @Transactional
    public DriverProfileDto createProfile(Long userId, CreateDriverProfileRequest request) {
        return createProfile(userId, request, null);
    }

    @Transactional
    public DriverProfileDto createProfile(Long userId, CreateDriverProfileRequest request, Long callerCompanyId) {
        User targetUser = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", userId));
        if (callerCompanyId != null && !callerCompanyId.equals(targetUser.getCompanyId())) {
            throw new BusinessException("Access Denied: Driver belongs to another company", HttpStatus.FORBIDDEN);
        }
        
        if (driverProfileRepository.findByUserId(userId).isPresent()) {
            throw new BusinessException("Driver profile already exists for this user", HttpStatus.CONFLICT);
        }

        Long targetCompanyId = targetUser.getCompanyId();
        if (targetCompanyId != null) {
            int maxDrivers = (companyRepository != null)
                    ? companyRepository.findById(targetCompanyId).map(Company::getMaxDrivers).orElse(DEFAULT_MAX_DRIVERS)
                    : DEFAULT_MAX_DRIVERS;
            long currentDrivers = Math.max(
                    driverProfileRepository.countByCompanyId(targetCompanyId),
                    userRepository.countByCompanyIdAndRole(targetCompanyId, "DRIVER")
            );
            if (currentDrivers >= maxDrivers) {
                throw new BusinessException("Company limit reached: Maximum " + maxDrivers + " drivers allowed", HttpStatus.BAD_REQUEST);
            }
        }

        DriverProfile profile = new DriverProfile(
            userId,
            request.licenseNumber(),
            request.vehicleId(),
            false
        );
        profile.setCompanyId(targetUser.getCompanyId());
            
        return mapToDto(driverProfileRepository.save(profile), null);
    }

    @Transactional
    public DriverProfileDto toggleAvailability(Long userId) {
        DriverProfile profile = driverProfileRepository.findByUserId(userId)
            .orElseThrow(() -> new ResourceNotFoundException("DriverProfile", "userId", userId));
            
        profile.setIsAvailable(!Boolean.TRUE.equals(profile.getIsAvailable()));
        return mapToDto(driverProfileRepository.save(profile), null);
    }

    @Transactional
    public void deleteDriver(Long userId) {
        deleteDriver(userId, null);
    }

    @Transactional
    public void deleteDriver(Long userId, Long callerCompanyId) {
        DriverProfile profile = driverProfileRepository.findByUserId(userId)
            .orElseThrow(() -> new ResourceNotFoundException("DriverProfile", "userId", userId));
        if (callerCompanyId != null) {
            User driver = userRepository.findById(userId).orElse(null);
            if (driver == null || !callerCompanyId.equals(driver.getCompanyId())) {
                throw new BusinessException("Access Denied: Driver belongs to another company", HttpStatus.FORBIDDEN);
            }
        }
        try {
            if (jdbcTemplate != null) {
                Integer activeCount = jdbcTemplate.queryForObject(
                        "SELECT COUNT(*) FROM shipments WHERE driver_id = ? AND status IN ('ASSIGNED', 'EN_ROUTE_TO_PICKUP', 'AT_PICKUP', 'DISPATCHED', 'IN_TRANSIT')",
                        Integer.class, userId);
                if (activeCount != null && activeCount > 0) {
                    throw new BusinessException("Cannot delete driver while assigned to active shipments.", HttpStatus.CONFLICT);
                }
                jdbcTemplate.update("UPDATE gps_devices SET driver_id = NULL WHERE driver_id = ?", userId);
                jdbcTemplate.update("UPDATE shipments SET driver_id = NULL WHERE driver_id = ?", userId);
                jdbcTemplate.update("UPDATE gps_events SET driver_id = NULL WHERE driver_id = ?", userId);
                jdbcTemplate.update("DELETE FROM driver_shifts WHERE driver_id = ?", userId);
                jdbcTemplate.update("DELETE FROM incident_reports WHERE driver_id = ?", userId);
                jdbcTemplate.update("DELETE FROM invitation_tokens WHERE user_id = ?", userId);
                jdbcTemplate.update("DELETE FROM refresh_tokens WHERE user_id = ?", userId);
            }
            driverProfileRepository.delete(profile);
            userRepository.deleteById(userId);
        } catch (org.springframework.dao.DataIntegrityViolationException e) {
            throw new BusinessException("Cannot delete driver because they are still referenced by other records (e.g. shipments or shifts).", HttpStatus.CONFLICT);
        }
    }

    /**
     * Maps a DriverProfile to DTO. If usersById is provided, uses the batch-loaded map
     * to avoid individual DB lookups. Falls back to a single query when the map is null.
     */
    private DriverProfileDto mapToDto(DriverProfile profile, Map<Long, User> usersById) {
        String userName = null;
        String email = null;
        if (usersById != null) {
            User user = usersById.get(profile.getUserId());
            if (user != null) {
                userName = user.getName();
                email = user.getEmail();
            }
        } else {
            User user = userRepository.findById(profile.getUserId()).orElse(null);
            if (user != null) {
                userName = user.getName();
                email = user.getEmail();
            }
        }
        return new DriverProfileDto(
            profile.getId(),
            profile.getUserId(),
            userName,
            email,
            profile.getLicenseNumber(),
            profile.getVehicleId(),
            profile.getIsAvailable(),
            profile.getCreatedAt(),
            profile.getUpdatedAt()
        );
    }
}
