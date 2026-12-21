package com.aeris.config;

import com.aeris.model.User;
import com.aeris.repository.UserRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

@Component
public class AdminBootstrap implements ApplicationRunner {
    private static final Logger log = LoggerFactory.getLogger(AdminBootstrap.class);
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final String email;
    private final String password;
    private final String phone;
    private final String name;

    public AdminBootstrap(
        UserRepository userRepository,
        PasswordEncoder passwordEncoder,
        @Value("${aeris.admin.email:}") String email,
        @Value("${aeris.admin.password:}") String password,
        @Value("${aeris.admin.phone:}") String phone,
        @Value("${aeris.admin.name:AERIS Administrator}") String name
    ) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.email = email;
        this.password = password;
        this.phone = phone;
        this.name = name;
    }

    @Override
    public void run(ApplicationArguments args) {
        if (email.isBlank() && password.isBlank() && phone.isBlank()) {
            log.info("Initial admin bootstrap is not configured");
            return;
        }
        if (email.isBlank() || password.isBlank() || phone.isBlank()) {
            throw new IllegalStateException(
                "AERIS_ADMIN_EMAIL, AERIS_ADMIN_PASSWORD, and AERIS_ADMIN_PHONE must be configured together");
        }
        if (!userRepository.findByRoleIgnoreCase("admin").isEmpty()) return;
        if (userRepository.findByEmailIgnoreCase(email).isPresent()
            || userRepository.findByPhone(phone).isPresent()) {
            throw new IllegalStateException("Admin bootstrap email or phone is already in use");
        }
        User admin = new User();
        admin.setName(name);
        admin.setEmail(email);
        admin.setPhone(phone);
        admin.setPassword(passwordEncoder.encode(password));
        admin.setRole("ADMIN");
        userRepository.save(admin);
        log.info("Bootstrapped initial administrator account");
    }
}
