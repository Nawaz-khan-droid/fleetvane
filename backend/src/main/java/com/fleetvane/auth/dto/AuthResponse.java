package com.fleetvane.auth.dto;

public record AuthResponse(
    String accessToken,
    UserDto user
) {
    public record UserDto(
        Long id,
        String email,
        String name,
        String role,
        Long companyId,
        String companyName,
        boolean isDemo
    ) {
        public UserDto(Long id, String email, String name, String role) {
            this(id, email, name, role, null, null, false);
        }

        public UserDto(Long id, String email, String name, String role, Long companyId, boolean isDemo) {
            this(id, email, name, role, companyId, null, isDemo);
        }
    }
}
