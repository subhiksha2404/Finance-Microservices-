package com.examly.springappuserservice.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.examly.springappuserservice.model.Role;
import com.examly.springappuserservice.model.User;

public interface UserRepository extends JpaRepository<User, Long> {

    Optional<User> findByUsername(String username);

    boolean existsByUsername(String username);

    boolean existsByEmail(String email);

    // Search by name, username or email (case-insensitive)
    @Query("SELECT u FROM User u WHERE " +
           "LOWER(u.firstName) LIKE LOWER(CONCAT('%', :name, '%')) OR " +
           "LOWER(u.lastName)  LIKE LOWER(CONCAT('%', :name, '%')) OR " +
           "LOWER(u.username)  LIKE LOWER(CONCAT('%', :name, '%')) OR " +
           "LOWER(u.email)     LIKE LOWER(CONCAT('%', :name, '%'))")
    List<User> searchByName(@Param("name") String name);

    // Filter by role
    List<User> findByRole(Role role);
}