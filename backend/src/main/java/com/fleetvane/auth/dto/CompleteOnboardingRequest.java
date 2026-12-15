package com.fleetvane.auth.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

public record CompleteOnboardingRequest(
    @NotBlank(message = "Role is required")
    @Pattern(regexp = "^(MANAGER|CLIENT)$", message = "Role must be MANAGER or CLIENT")
    String role,
    
    @NotBlank(message = "Company Name is required")
    String companyName,
    
    @Pattern(regexp = "^$|^[+0-9() -]{7,20}$", message = "Phone number must be valid if provided")
    String phoneNumber,
    
    String metric,
    String industry
) {}
