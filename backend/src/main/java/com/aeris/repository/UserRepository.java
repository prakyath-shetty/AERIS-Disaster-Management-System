package com.aeris.repository;

import com.aeris.model.User;
import java.util.List;
import java.util.Optional;
import org.springframework.data.mongodb.repository.MongoRepository;

public interface UserRepository extends MongoRepository<User, String> {
    Optional<User> findByEmailIgnoreCase(String email);
    Optional<User> findByPhone(String phone);
    List<User> findByRoleIn(List<String> roles);
    Optional<User> findFirstByRoleAndDepartmentAndAvailability(String role, String department, boolean availability);
    Optional<User> findFirstByRoleIgnoreCaseAndDepartmentIgnoreCaseAndAvailability(
        String role, String department, boolean availability);
    List<User> findByRoleIgnoreCase(String role);
}
