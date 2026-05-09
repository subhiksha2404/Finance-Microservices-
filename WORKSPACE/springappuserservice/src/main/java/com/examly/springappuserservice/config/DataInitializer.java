package com.examly.springappuserservice.config;

import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;

import com.examly.springappuserservice.model.Role;
import com.examly.springappuserservice.model.User;
import com.examly.springappuserservice.repository.UserRepository;

@Configuration
public class DataInitializer {

    @Bean
    CommandLineRunner init(UserRepository repo, PasswordEncoder passwordEncoder, JdbcTemplate jdbcTemplate) {
        return args -> {
            // Reset auto_increment before inserting
            jdbcTemplate.execute("ALTER TABLE users AUTO_INCREMENT = 1");

            // Admin user
            if (!repo.existsByUsername("admin")) {
                User admin = new User();
                admin.setUsername("admin");
                admin.setEmail("admin@test.com");
                admin.setPassword(passwordEncoder.encode("Admin@123"));
                admin.setFirstName("Admin");
                admin.setLastName("User");
                admin.setPhone("555-0101");
                admin.setAddress("123 Admin St, Admin City");
                admin.setRole(Role.ADMIN);
                admin.setIsActive(true);
                repo.save(admin);
            }

            // Finance Manager user
            if (!repo.existsByUsername("manager")) {
                User manager = new User();
                manager.setUsername("manager");
                manager.setEmail("manager@test.com");
                manager.setPassword(passwordEncoder.encode("Manager@123"));
                manager.setFirstName("Manager");
                manager.setLastName("User");
                manager.setPhone("555-0102");
                manager.setAddress("456 Manager Ave, Manager City");
                manager.setRole(Role.FINANCE_MANAGER);
                manager.setIsActive(true);
                repo.save(manager);
            }

            // Account Holder user
            if (!repo.existsByUsername("account1")) {
                User acc = new User();
                acc.setUsername("account1");
                acc.setEmail("acc@test.com");
                acc.setPassword(passwordEncoder.encode("Account1@123"));
                acc.setFirstName("Account");
                acc.setLastName("Holder");
                acc.setPhone("555-0103");
                acc.setAddress("789 Account Blvd, Account City");
                acc.setRole(Role.ACCOUNT_HOLDER);
                acc.setIsActive(true);
                repo.save(acc);
            }
        };
    }
}