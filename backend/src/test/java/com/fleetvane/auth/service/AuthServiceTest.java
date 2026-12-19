package com.fleetvane.auth.service;

import com.fleetvane.auth.dto.AuthResponse;
import com.fleetvane.auth.dto.LoginRequest;
import com.fleetvane.auth.dto.SignupRequest;
import com.fleetvane.auth.entity.User;
import com.fleetvane.auth.repository.RefreshTokenRepository;
import com.fleetvane.auth.repository.UserRepository;
import com.fleetvane.shared.exception.BusinessException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AuthServiceTest {

    @Mock
    private UserRepository userRepository;
    
    @Mock
    private RefreshTokenRepository refreshTokenRepository;
    
    @Mock
    private PasswordEncoder passwordEncoder;
    
    @Mock
    private JwtService jwtService;

    private AuthService authService;

    private User user;

    @BeforeEach
    void setUp() {
        authService = new AuthService(
                userRepository, 
                refreshTokenRepository, 
                passwordEncoder, 
                jwtService, 
                86400000L
        );
        
        user = new User();
        user.setId(1L);
        user.setEmail("test@fleetvane.com");
        user.setPasswordHash("encoded_password");
        user.setName("Test");
        user.setRole("CLIENT");
        user.setStatus("ACTIVE");
    }

    @Test
    void testLogin_DeactivatedUser() {
        LoginRequest request = new LoginRequest("test@fleetvane.com", "password");
        
        User deactivatedUser = new User();
        deactivatedUser.setEmail("test@fleetvane.com");
        deactivatedUser.setPasswordHash("encoded_password");
        deactivatedUser.setStatus("DEACTIVATED");

        when(userRepository.findByEmail(request.email())).thenReturn(Optional.of(deactivatedUser));
        when(passwordEncoder.matches("password", "encoded_password")).thenReturn(true);
        
        BusinessException exception = assertThrows(BusinessException.class, () -> {
            authService.login(request);
        });
        
        assertEquals(HttpStatus.FORBIDDEN, exception.getStatus());
        assertEquals("Account is not active", exception.getMessage());
    }

    @Test
    void testLogin_Success() {
        LoginRequest request = new LoginRequest("test@fleetvane.com", "password");
        
        when(userRepository.findByEmail(request.email())).thenReturn(Optional.of(user));
        when(passwordEncoder.matches("password", "encoded_password")).thenReturn(true);
        when(jwtService.generateToken(user)).thenReturn("mock_jwt_token");
        
        AuthService.AuthResult result = authService.login(request);
        
        assertNotNull(result);
        assertNotNull(result.response());
        assertEquals("mock_jwt_token", result.response().accessToken());
        assertEquals(1L, result.response().user().id());
        assertEquals("CLIENT", result.response().user().role());
        
        verify(refreshTokenRepository).save(any());
    }

    @Test
    void testLogin_BadCredentials() {
        LoginRequest request = new LoginRequest("test@fleetvane.com", "wrong_password");
        
        when(userRepository.findByEmail(request.email())).thenReturn(Optional.of(user));
        when(passwordEncoder.matches("wrong_password", "encoded_password")).thenReturn(false);
        
        BusinessException exception = assertThrows(BusinessException.class, () -> {
            authService.login(request);
        });
        
        assertEquals(HttpStatus.UNAUTHORIZED, exception.getStatus());
        assertEquals("Invalid credentials", exception.getMessage());
        
        verify(jwtService, never()).generateToken(any());
        verify(refreshTokenRepository, never()).save(any());
    }

    @Test
    void testSignup_ClientIsImmediatelyActive() {
        SignupRequest request = new SignupRequest("New Shipper", "newshipper@fleetvane.com", "Password123!", "CLIENT");

        when(userRepository.findByEmail(request.email())).thenReturn(Optional.empty());
        when(userRepository.count()).thenReturn(1L);
        when(passwordEncoder.encode("Password123!")).thenReturn("encoded_pass");
        when(userRepository.save(any(User.class))).thenAnswer(inv -> {
            User saved = inv.getArgument(0);
            saved.setId(42L);
            return saved;
        });
        when(jwtService.generateToken(any(User.class))).thenReturn("signup_jwt");

        AuthService.AuthResult result = authService.signup(request);

        assertNotNull(result);
        assertEquals("signup_jwt", result.response().accessToken());
        verify(userRepository).save(argThat(u ->
                "CLIENT".equals(u.getRole())
                        && "ACTIVE".equals(u.getStatus())
                        && u.isTermsAccepted()
                        && u.getTermsAcceptedAt() != null
                        && "beta-2026-12-15".equals(u.getTermsVersion())
        ));
    }

    @Test
    void testSignup_RejectsMissingConsent() {
        SignupRequest request = new SignupRequest("New Shipper", "noconsent@fleetvane.com", "Password123!", "CLIENT", false);
        when(userRepository.findByEmail(request.email())).thenReturn(Optional.empty());

        BusinessException exception = assertThrows(BusinessException.class, () -> authService.signup(request));
        assertEquals(HttpStatus.BAD_REQUEST, exception.getStatus());
        verify(userRepository, never()).save(any());
    }

    @Test
    void testDeleteAccount_RejectsAdminSelfDeletion() {
        User adminUser = new User("admin@fleetvane.com", "hash", "Admin", "ADMIN");
        adminUser.setId(99L);
        when(userRepository.findById(99L)).thenReturn(Optional.of(adminUser));

        BusinessException ex = assertThrows(BusinessException.class, () -> authService.deleteAccount(99L));
        assertEquals(HttpStatus.FORBIDDEN, ex.getStatus());
        verify(userRepository, never()).delete(any());
    }

    @Test
    void testDeleteAccount_RejectsDemoAccountDeletion() {
        User demoUser = new User("manager@fleetvane.com", "hash", "Operations Manager", "MANAGER");
        demoUser.setId(42L);
        demoUser.setDemo(true);
        when(userRepository.findById(42L)).thenReturn(Optional.of(demoUser));

        BusinessException ex = assertThrows(BusinessException.class, () -> authService.deleteAccount(42L));
        assertEquals(HttpStatus.FORBIDDEN, ex.getStatus());
        verify(userRepository, never()).delete(any());
    }

    @Test
    void testDeleteAccount_DeletesNonAdminCleanly() {
        when(userRepository.findById(1L)).thenReturn(Optional.of(user));

        authService.deleteAccount(1L);

        verify(refreshTokenRepository).revokeAllByUser(eq(1L), any());
        verify(userRepository).delete(user);
        verify(userRepository).flush();
    }
}
