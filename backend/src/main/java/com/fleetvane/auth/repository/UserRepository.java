package com.fleetvane.auth.repository;

import com.fleetvane.auth.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByEmail(String email);
    boolean existsByEmailIgnoreCase(String email);
    boolean existsByRoleIgnoreCase(String role);
    long countByRoleIgnoreCase(String role);
    long countByCompanyIdAndRole(Long companyId, String role);
    Optional<User> findFirstByCompanyIdAndRole(Long companyId, String role);
    List<User> findByCompanyIdAndRoleIgnoreCase(Long companyId, String role);
    List<User> findByRoleIgnoreCaseInOrderByCreatedAtDesc(Collection<String> roles);
}
