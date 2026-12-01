package com.fleetvane.bootstrap;

import com.fleetvane.auth.entity.User;
import com.fleetvane.auth.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.annotation.Order;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

/**
 * Ensures the platform has a Sole ADMIN account seeded from configuration/env vars
 * regardless of active Spring profile. Never creates a second ADMIN account.
 */
@Component
@Order(1)
public class SoleAdminBootstrap implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(SoleAdminBootstrap.class);

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final String adminEmail;
    private final String adminPassword;

    public SoleAdminBootstrap(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            @Value("${fleetvane.admin.email:${ADMIN_EMAIL:${fleetvane.demo.admin-email:admin@fleetvane.com}}}") String adminEmail,
            @Value("${fleetvane.admin.password:${ADMIN_PASSWORD:${fleetvane.demo.admin-password:Admin123!}}}") String adminPassword) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.adminEmail = adminEmail;
        this.adminPassword = adminPassword;
    }

    @Override
    public void run(String... args) {
        if (userRepository.existsByRoleIgnoreCase("ADMIN")) {
            return;
        }
        if (adminEmail == null || adminEmail.isBlank() || adminPassword == null || adminPassword.isBlank()) {
            log.warn("Sole ADMIN missing and admin bootstrap credentials are blank.");
            return;
        }
        String normalizedEmail = adminEmail.trim().toLowerCase();
        if (userRepository.existsByEmailIgnoreCase(normalizedEmail)) {
            return;
        }
        User admin = new User(normalizedEmail, passwordEncoder.encode(adminPassword), "System Administrator", "ADMIN");
        admin.setStatus("ACTIVE");
        admin.setDemo(false);
        userRepository.save(admin);
        log.info("Bootstrapped Sole ADMIN account: {}", normalizedEmail);
    }
}
