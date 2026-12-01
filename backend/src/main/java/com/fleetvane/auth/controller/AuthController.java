package com.fleetvane.auth.controller;

import com.fleetvane.auth.dto.AuthResponse;
import com.fleetvane.auth.dto.ChangePasswordRequest;
import com.fleetvane.auth.dto.LoginRequest;
import com.fleetvane.auth.dto.SignupRequest;
import com.fleetvane.auth.dto.CompleteOnboardingRequest;
import com.fleetvane.auth.service.AuthService;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.util.WebUtils;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/signup")
    public ResponseEntity<AuthResponse> signup(@Valid @RequestBody SignupRequest request, HttpServletRequest httpRequest, HttpServletResponse response) {
        AuthService.AuthResult result = authService.signup(request);
        setRefreshTokenCookie(httpRequest, response, result.rawRefreshToken());
        return ResponseEntity.ok(result.response());
    }

    @PostMapping("/login")
    public ResponseEntity<AuthResponse> login(@Valid @RequestBody LoginRequest request, HttpServletRequest httpRequest, HttpServletResponse response) {
        AuthService.AuthResult result = authService.login(request);
        setRefreshTokenCookie(httpRequest, response, result.rawRefreshToken());
        return ResponseEntity.ok(result.response());
    }

    @PostMapping("/refresh")
    public ResponseEntity<AuthResponse> refresh(HttpServletRequest request, HttpServletResponse response) {
        Cookie cookie = WebUtils.getCookie(request, "refresh_token");
        if (cookie == null || cookie.getValue() == null || cookie.getValue().isBlank()) {
            return ResponseEntity.status(401).build();
        }

        AuthService.AuthResult result = authService.refresh(cookie.getValue());
        setRefreshTokenCookie(request, response, result.rawRefreshToken());
        return ResponseEntity.ok(result.response());
    }
    
    private void setRefreshTokenCookie(HttpServletRequest request, HttpServletResponse response, String refreshToken) {
        boolean secure = request.isSecure() || "https".equalsIgnoreCase(request.getScheme());
        StringBuilder cookieHeader = new StringBuilder();
        cookieHeader.append("refresh_token=").append(refreshToken)
                .append("; Max-Age=").append(7 * 24 * 60 * 60)
                .append("; Path=/; HttpOnly; SameSite=Lax");

        if (secure) {
            cookieHeader.append("; Secure");
        }

        response.addHeader("Set-Cookie", cookieHeader.toString());
    }

    @PostMapping("/logout")
    public ResponseEntity<Void> logout(HttpServletRequest request, HttpServletResponse response) {
        Cookie cookie = WebUtils.getCookie(request, "refresh_token");
        if (cookie != null) {
            authService.logout(cookie.getValue());
        }
        
        Cookie deleteCookie = new Cookie("refresh_token", null);
        deleteCookie.setMaxAge(0);
        deleteCookie.setPath("/");
        deleteCookie.setHttpOnly(true);
        deleteCookie.setSecure(true);
        response.addCookie(deleteCookie);
        
        return ResponseEntity.ok().build();
    }

    @GetMapping("/me")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<AuthResponse.UserDto> me(Authentication authentication) {
        Long userId = Long.parseLong(authentication.getName());
        return ResponseEntity.ok(authService.getCurrentUser(userId));
    }

    @PostMapping("/change-password")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<java.util.Map<String, String>> changePassword(
            @Valid @RequestBody ChangePasswordRequest request,
            Authentication authentication) {
        Long userId = Long.parseLong(authentication.getName());
        authService.changePassword(userId, request);
        return ResponseEntity.ok(java.util.Map.of("message", "Password updated successfully"));
    }

    @PostMapping("/complete-onboarding")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<AuthResponse> completeOnboarding(
            @Valid @RequestBody CompleteOnboardingRequest request,
            Authentication authentication,
            HttpServletRequest httpRequest, 
            HttpServletResponse response) {
        
        Long userId = Long.parseLong(authentication.getName());
        AuthService.AuthResult result = authService.completeOnboarding(userId, request);
        setRefreshTokenCookie(httpRequest, response, result.rawRefreshToken());
        
        return ResponseEntity.ok(result.response());
    }

    @DeleteMapping("/account")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<Void> deleteAccount(
            Authentication authentication,
            HttpServletRequest request, 
            HttpServletResponse response) {
        
        Long userId = Long.parseLong(authentication.getName());
        authService.deleteAccount(userId);
        
        Cookie deleteCookie = new Cookie("refresh_token", null);
        deleteCookie.setMaxAge(0);
        deleteCookie.setPath("/");
        deleteCookie.setHttpOnly(true);
        deleteCookie.setSecure(true);
        response.addCookie(deleteCookie);
        
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/cleanup-test-users")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<String> cleanupTestUsers() {
        authService.cleanupTestUsers();
        return ResponseEntity.ok("Deleted all users except admin and client");
    }
}
