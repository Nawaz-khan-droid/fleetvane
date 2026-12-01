package com.fleetvane.shared.controller;

import com.fleetvane.auth.entity.User;
import com.fleetvane.auth.repository.UserRepository;
import com.fleetvane.shared.dto.CompanyDto;
import com.fleetvane.shared.entity.Company;
import com.fleetvane.shared.exception.BusinessException;
import com.fleetvane.shared.repository.CompanyRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/companies")
public class CompanyController {

    private final CompanyRepository companyRepository;
    private final UserRepository userRepository;
    private final JdbcTemplate jdbcTemplate;

    @Autowired
    public CompanyController(CompanyRepository companyRepository,
                             UserRepository userRepository,
                             JdbcTemplate jdbcTemplate) {
        this.companyRepository = companyRepository;
        this.userRepository = userRepository;
        this.jdbcTemplate = jdbcTemplate;
    }

    public CompanyController(CompanyRepository companyRepository) {
        this(companyRepository, null, null);
    }

    @GetMapping
    public List<CompanyDto> getCompanies(
            @RequestParam(required = false) String type,
            @RequestParam(required = false) String search) {
        List<Company> companies;
        if (type != null && !type.isBlank()) {
            companies = companyRepository.findByType(type.toUpperCase(Locale.ROOT));
        } else {
            companies = companyRepository.findAll();
        }

        String q = (search != null && !search.isBlank()) ? search.trim().toLowerCase(Locale.ROOT) : null;
        return companies.stream()
                .filter(c -> q == null || (c.getName() != null && c.getName().toLowerCase(Locale.ROOT).contains(q)))
                .map(c -> new CompanyDto(c.getId(), c.getName(), c.getType()))
                .collect(Collectors.toList());
    }

    @GetMapping("/me/quotas")
    @PreAuthorize("hasAnyAuthority('MANAGER', 'ADMIN', 'ROLE_MANAGER', 'ROLE_ADMIN')")
    public Map<String, Object> getMyCompanyQuotas(Authentication authentication) {
        if (userRepository == null || authentication == null) {
            throw new BusinessException("Quota lookup unavailable", HttpStatus.INTERNAL_SERVER_ERROR);
        }
        Long userId = Long.parseLong(authentication.getName());
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new BusinessException("Authenticated user not found", HttpStatus.UNAUTHORIZED));
        if (user.getCompanyId() == null) {
            throw new BusinessException("Your account is not assigned to a company", HttpStatus.FORBIDDEN);
        }
        Long companyId = user.getCompanyId();
        Company company = companyRepository.findById(companyId)
                .orElseThrow(() -> new BusinessException("Company not found", HttpStatus.NOT_FOUND));

        long vehicleCount = countSafely("SELECT COUNT(*) FROM vehicles WHERE company_id = ?", companyId);
        long driverCount = countSafely("SELECT COUNT(*) FROM users WHERE company_id = ? AND UPPER(role) = 'DRIVER'", companyId);
        long deviceCount = countSafely("SELECT COUNT(*) FROM gps_devices WHERE company_id = ?", companyId);

        return Map.of(
                "companyId", company.getId(),
                "companyName", company.getName(),
                "vehicleCount", vehicleCount,
                "maxVehicles", company.getMaxVehicles(),
                "driverCount", driverCount,
                "maxDrivers", company.getMaxDrivers(),
                "deviceCount", deviceCount,
                "maxDevices", company.getMaxDevices()
        );
    }

    private long countSafely(String sql, Long companyId) {
        if (jdbcTemplate == null) return 0L;
        Long val = jdbcTemplate.queryForObject(sql, Long.class, companyId);
        return val != null ? val : 0L;
    }
}
