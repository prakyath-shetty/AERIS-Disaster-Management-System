package com.aeris.service;

import com.aeris.dto.AuthDtos;
import com.aeris.exception.ApiException;
import com.aeris.model.User;
import com.aeris.repository.UserRepository;
import com.aeris.security.JwtService;
import java.util.List;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

@Service
public class AuthService {
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public AuthService(UserRepository userRepository, PasswordEncoder passwordEncoder, JwtService jwtService) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    public Map<String, Object> register(AuthDtos.RegisterRequest request) {
        if (request.email() != null && userRepository.findByEmailIgnoreCase(request.email()).isPresent()) {
            throw new ApiException(HttpStatus.CONFLICT, "Authority or user already exists");
        }
        if (request.phone() != null && userRepository.findByPhone(request.phone()).isPresent()) {
            throw new ApiException(HttpStatus.CONFLICT, "Phone number already exists");
        }
        User user = new User();
        user.setName(request.name());
        user.setPhone(request.phone());
        user.setEmail(request.email());
        user.setPassword(passwordEncoder.encode(request.password()));
        user.setDepartment(request.department());
        String role = request.role() == null ? "AUTHORITY" : request.role().toUpperCase();
        if (!List.of("CITIZEN", "AUTHORITY", "ADMIN").contains(role)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Invalid role");
        }
        user.setRole(role);
        userRepository.save(user);
        user.setPassword(null);
        return Map.of("success", true, "data", user);
    }

    public Map<String, Object> registerCitizen(AuthDtos.RegisterRequest request) {
        AuthDtos.RegisterRequest citizenRequest = new AuthDtos.RegisterRequest(
            request.name(), request.phone(), request.email(), request.password(),
            null, "CITIZEN");
        return register(citizenRequest);
    }

    public Map<String, Object> login(AuthDtos.LoginRequest request) {
        User user = userRepository.findByEmailIgnoreCase(request.email())
            .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "Invalid credentials"));
        if (!passwordEncoder.matches(request.password(), user.getPassword())) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Invalid credentials");
        }
        String token = jwtService.generateToken(user.getId(), user.getRole());
        Map<String, Object> safeUser = Map.of(
            "id", user.getId(),
            "name", user.getName(),
            "email", user.getEmail() == null ? "" : user.getEmail(),
            "role", user.getRole());
        return Map.of("success", true, "token", token, "user", safeUser);
    }

    public List<User> getAuthorities() {
        return java.util.stream.Stream.concat(
            userRepository.findByRoleIgnoreCase("authority").stream(),
            userRepository.findByRoleIgnoreCase("admin").stream())
            .collect(java.util.stream.Collectors.toMap(User::getId, user -> user, (first, ignored) -> first))
            .values().stream()
            .peek(user -> user.setPassword(null))
            .toList();
    }

    public User currentUser(String id) {
        User user = userRepository.findById(id).orElseThrow(
            () -> new ApiException(HttpStatus.NOT_FOUND, "User not found"));
        user.setPassword(null);
        return user;
    }

    public User updateLanguage(String id, String language) {
        if (!List.of("en", "kn", "hi").contains(language)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Language must be en, kn, or hi");
        }
        User user = userRepository.findById(id).orElseThrow(
            () -> new ApiException(HttpStatus.NOT_FOUND, "User not found"));
        user.setLanguage(language);
        userRepository.save(user);
        user.setPassword(null);
        return user;
    }

    public List<User> getAllUsers() {
        return userRepository.findAll().stream()
            .peek(user -> user.setPassword(null))
            .toList();
    }

    public User setAuthorityAvailability(String id, boolean available) {
        User user = userRepository.findById(id)
            .filter(account -> "AUTHORITY".equalsIgnoreCase(account.getRole()))
            .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Authority not found"));
        user.setAvailability(available);
        userRepository.save(user);
        user.setPassword(null);
        return user;
    }

    public void deleteAuthority(String id) {
        User user = userRepository.findById(id).orElseThrow(
            () -> new ApiException(HttpStatus.NOT_FOUND, "User not found"));
        if ("ADMIN".equalsIgnoreCase(user.getRole())) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Cannot delete admin");
        }
        userRepository.deleteById(id);
    }
}
