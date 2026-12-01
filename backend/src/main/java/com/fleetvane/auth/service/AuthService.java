package com.fleetvane.auth.service;

import com.fleetvane.auth.dto.AuthResponse;
import com.fleetvane.auth.dto.ChangePasswordRequest;
import com.fleetvane.auth.dto.LoginRequest;
import com.fleetvane.auth.dto.SignupRequest;
import com.fleetvane.auth.dto.CompleteOnboardingRequest;
import com.fleetvane.auth.entity.RefreshToken;
import com.fleetvane.auth.entity.User;
import com.fleetvane.auth.repository.RefreshTokenRepository;
import com.fleetvane.auth.repository.UserRepository;
import com.fleetvane.shared.entity.Company;
import com.fleetvane.shared.exception.BusinessException;
import com.fleetvane.shared.repository.CompanyRepository;
import jakarta.transaction.Transactional;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Instant;
import java.util.Base64;
import java.util.UUID;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final CompanyRepository companyRepository;
    private final long refreshTokenDurationMs;

    @Autowired
    public AuthService(UserRepository userRepository,
                       RefreshTokenRepository refreshTokenRepository,
                       PasswordEncoder passwordEncoder,
                       JwtService jwtService,
                       CompanyRepository companyRepository,
                       @Value("${fleetvane.jwt.refresh-token-expiration-ms}") long refreshTokenDurationMs) {
        this.userRepository = userRepository;
        this.refreshTokenRepository = refreshTokenRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.companyRepository = companyRepository;
        this.refreshTokenDurationMs = refreshTokenDurationMs;
    }

    public AuthService(UserRepository userRepository,
                       RefreshTokenRepository refreshTokenRepository,
                       PasswordEncoder passwordEncoder,
                       JwtService jwtService,
                       long refreshTokenDurationMs) {
        this(userRepository, refreshTokenRepository, passwordEncoder, jwtService, null, refreshTokenDurationMs);
    }

    @Transactional
    public AuthResult signup(SignupRequest request) {
        if (userRepository.findByEmail(request.email()).isPresent()) {
            throw new BusinessException("Email already in use", HttpStatus.CONFLICT);
        }

        String requestedRole = (request.role() != null && !request.role().isBlank()) ? request.role().trim().toUpperCase() : "CLIENT";

        // Sole Admin RBAC: reject any attempt to self-register as ADMIN
        if ("ADMIN".equals(requestedRole)) {
            throw new BusinessException(
                    "Self-registration for role 'ADMIN' is forbidden.",
                    HttpStatus.FORBIDDEN
            );
        }

        if (!"CLIENT".equals(requestedRole) && userRepository.count() > 0) {
            throw new BusinessException(
                    "Self-registration for role '" + requestedRole + "' is forbidden. Public registration is restricted to CLIENT.",
                    HttpStatus.FORBIDDEN
            );
        }

        String assignedRole = (userRepository.count() == 0 && "MANAGER".equals(requestedRole)) ? "MANAGER" : "CLIENT";

        User user = new User(
                request.email(),
                passwordEncoder.encode(request.password()),
                request.name(),
                assignedRole
        );
        user.setStatus("ACTIVE");

        User savedUser = userRepository.save(user);
        return authenticateAndGenerateTokens(savedUser);
    }

    @Transactional
    public AuthResponse provisionUser(SignupRequest request, String targetRole, Long managerCompanyId) {
        if (userRepository.findByEmail(request.email()).isPresent()) {
            throw new BusinessException("Email already in use", HttpStatus.CONFLICT);
        }

        User user = new User(
                request.email(),
                passwordEncoder.encode(request.password()),
                request.name(),
                targetRole
        );
        user.setCompanyId(managerCompanyId);

        User savedUser = userRepository.save(user);
        return new AuthResponse(
                null,
                toUserDto(savedUser)
        );
    }

    @Transactional
    public AuthResult login(LoginRequest request) {
        User user = userRepository.findByEmail(request.email())
                .orElseThrow(() -> new BusinessException("Invalid credentials", HttpStatus.UNAUTHORIZED));

        if (!passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            throw new BusinessException("Invalid credentials", HttpStatus.UNAUTHORIZED);
        }

        if (!"ACTIVE".equalsIgnoreCase(user.getStatus())) {
            throw new BusinessException("Account is not active", HttpStatus.FORBIDDEN);
        }

        return authenticateAndGenerateTokens(user);
    }

    @Transactional
    public AuthService.AuthResult refresh(String rawRefreshToken) {
        String tokenHash = hashToken(rawRefreshToken);
        
        RefreshToken refreshToken = refreshTokenRepository.findByTokenHash(tokenHash)
                .orElseThrow(() -> new BusinessException("Invalid refresh token", HttpStatus.UNAUTHORIZED));

        if (refreshToken.getRevokedAt() != null) {
            refreshTokenRepository.revokeFamily(refreshToken.getFamilyId(), Instant.now());
            throw new BusinessException("Token reuse detected. Family revoked.", HttpStatus.UNAUTHORIZED);
        }

        if (refreshToken.getExpiresAt().isBefore(Instant.now())) {
            throw new BusinessException("Refresh token expired", HttpStatus.UNAUTHORIZED);
        }

        if (!"ACTIVE".equalsIgnoreCase(refreshToken.getUser().getStatus())) {
            throw new BusinessException("Account is not active", HttpStatus.FORBIDDEN);
        }

        refreshToken.setRevokedAt(Instant.now());
        
        String newRawRefreshToken = UUID.randomUUID().toString();
        String newTokenHash = hashToken(newRawRefreshToken);
        
        RefreshToken newRefreshToken = new RefreshToken(
                UUID.randomUUID(),
                refreshToken.getUser(),
                newTokenHash,
                refreshToken.getFamilyId(),
                Instant.now().plusMillis(refreshTokenDurationMs)
        );
                
        refreshTokenRepository.save(newRefreshToken);
        refreshToken.setReplacedBy(newRefreshToken.getId());
        refreshTokenRepository.save(refreshToken);

        String accessToken = jwtService.generateToken(refreshToken.getUser());

        AuthResponse response = new AuthResponse(
                accessToken,
                toUserDto(refreshToken.getUser())
        );
        
        return new AuthService.AuthResult(response, newRawRefreshToken);
    }

    @Transactional
    public void logout(String rawRefreshToken) {
        if (rawRefreshToken == null || rawRefreshToken.isBlank()) return;
        
        String tokenHash = hashToken(rawRefreshToken);
        refreshTokenRepository.findByTokenHash(tokenHash).ifPresent(token -> {
            token.setRevokedAt(Instant.now());
            refreshTokenRepository.save(token);
        });
    }

    public AuthResult authenticateAndGenerateTokens(User user) {
        String accessToken = jwtService.generateToken(user);
        
        String rawRefreshToken = UUID.randomUUID().toString();
        String tokenHash = hashToken(rawRefreshToken);
        
        RefreshToken refreshToken = new RefreshToken(
                UUID.randomUUID(),
                user,
                tokenHash,
                UUID.randomUUID(),
                Instant.now().plusMillis(refreshTokenDurationMs)
        );
                
        refreshTokenRepository.save(refreshToken);

        AuthResponse response = new AuthResponse(
                accessToken,
                toUserDto(user)
        );

        return new AuthResult(response, rawRefreshToken);
    }

    public AuthResponse.UserDto getCurrentUser(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new BusinessException("User not found", HttpStatus.NOT_FOUND));
        return toUserDto(user);
    }

    private AuthResponse.UserDto toUserDto(User user) {
        String companyName = null;
        if (user.getCompany() != null) {
            companyName = user.getCompany().getName();
        } else if (user.getCompanyId() != null && companyRepository != null) {
            companyName = companyRepository.findById(user.getCompanyId())
                    .map(Company::getName)
                    .orElse(null);
        }
        return new AuthResponse.UserDto(
                user.getId(),
                user.getEmail(),
                user.getName(),
                user.getRole(),
                user.getCompanyId(),
                companyName,
                user.isDemo()
        );
    }
    
    public record AuthResult(AuthResponse response, String rawRefreshToken) {}
    
    @Transactional
    public AuthResult completeOnboarding(Long userId, CompleteOnboardingRequest request) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new BusinessException("User not found", HttpStatus.NOT_FOUND));

        if ("ADMIN".equalsIgnoreCase(user.getRole())) {
            throw new BusinessException("Admin accounts cannot change role via onboarding", HttpStatus.FORBIDDEN);
        }

        String targetRole = request.role() != null ? request.role().trim().toUpperCase() : "";
        if (!"MANAGER".equals(targetRole) && !"CLIENT".equals(targetRole)) {
            throw new BusinessException("Onboarding role must be MANAGER or CLIENT", HttpStatus.FORBIDDEN);
        }

        user.setRole(targetRole);
        user.setPhoneNumber(request.phoneNumber());
        
        if ("MANAGER".equals(targetRole)) {
            if (companyRepository == null) {
                throw new IllegalStateException("CompanyRepository must be configured for manager onboarding");
            }
            Company company = new Company(request.companyName().trim(), "TRANSPORT");
            company.setDemo(false);
            Company savedCompany = companyRepository.save(company);
            user.setCompanyId(savedCompany.getId());
        } else {
            // Shipper track: Independent client entity, NO carrier workspace root
            user.setCompanyId(null);
        }
        user.setDemo(false);
        
        user.setStatus("ACTIVE");
        userRepository.save(user);

        // Invalidate old refresh tokens
        refreshTokenRepository.revokeAllByUser(user.getId(), Instant.now());

        // Generate new tokens
        return authenticateAndGenerateTokens(user);
    }

    @Transactional
    public void changePassword(Long userId, ChangePasswordRequest request) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new BusinessException("User not found", HttpStatus.NOT_FOUND));

        if (!passwordEncoder.matches(request.currentPassword(), user.getPasswordHash())) {
            throw new BusinessException("Current password is incorrect", HttpStatus.BAD_REQUEST);
        }

        user.setPasswordHash(passwordEncoder.encode(request.newPassword()));
        userRepository.save(user);
    }

    @Transactional
    public void deleteAccount(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new BusinessException("User not found", HttpStatus.NOT_FOUND));

        refreshTokenRepository.revokeAllByUser(user.getId(), Instant.now());
        if (jdbcTemplate != null) {
            jdbcTemplate.update("UPDATE gps_devices SET driver_id = NULL WHERE driver_id = ?", userId);
            jdbcTemplate.update("UPDATE shipments SET driver_id = NULL WHERE driver_id = ?", userId);
            jdbcTemplate.update("UPDATE gps_events SET driver_id = NULL WHERE driver_id = ?", userId);
            jdbcTemplate.update("DELETE FROM driver_shifts WHERE driver_id = ?", userId);
            jdbcTemplate.update("DELETE FROM incident_reports WHERE driver_id = ?", userId);
            jdbcTemplate.update("DELETE FROM driver_profiles WHERE user_id = ?", userId);
            jdbcTemplate.update("DELETE FROM optimization_jobs WHERE requested_by = ?", userId);
            jdbcTemplate.update("DELETE FROM invitation_tokens WHERE user_id = ?", userId);
            jdbcTemplate.update("DELETE FROM refresh_tokens WHERE user_id = ?", userId);
        }
        userRepository.delete(user);
    }

    private String hashToken(String token) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] hash = digest.digest(token.getBytes(StandardCharsets.UTF_8));
            return Base64.getEncoder().encodeToString(hash);
        } catch (NoSuchAlgorithmException e) {
            throw new RuntimeException("SHA-256 not available", e);
        }
    }

    @org.springframework.beans.factory.annotation.Autowired
    private org.springframework.jdbc.core.JdbcTemplate jdbcTemplate;

    @Transactional
    public void cleanupTestUsers() {
        java.util.List<User> users = userRepository.findAll();
        for (User user : users) {
            if (!"admin@fleetvane.com".equals(user.getEmail()) && !"client@fleetvane.com".equals(user.getEmail())) {
                refreshTokenRepository.revokeAllByUser(user.getId(), Instant.now());
                
                // Clear driver references
                jdbcTemplate.update("UPDATE shipments SET driver_id = NULL WHERE driver_id = ?", user.getId());
                
                // Delete user's own records
                jdbcTemplate.update("DELETE FROM shipments WHERE client_id = ?", user.getId());
                
                // Delete optimization jobs instead of service_records
                jdbcTemplate.update("DELETE FROM optimization_jobs WHERE requested_by = ?", user.getId());
                
                userRepository.delete(user);
            }
        }
    }
}
