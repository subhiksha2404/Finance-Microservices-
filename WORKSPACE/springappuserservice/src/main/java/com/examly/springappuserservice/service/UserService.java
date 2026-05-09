package com.examly.springappuserservice.service;

import java.security.Key;
import java.util.Date;
import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import com.examly.springappuserservice.model.Role;
import com.examly.springappuserservice.model.User;
import com.examly.springappuserservice.repository.UserRepository;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.SignatureAlgorithm;
import io.jsonwebtoken.security.Keys;

@Service
public class UserService {

    @Autowired
    private UserRepository repo;

    @Autowired
    private PasswordEncoder passwordEncoder;

    // Must match ApiGateway's JwtUtil secret
    private static final String SECRET = "finance-secret-key-which-is-long-enough-for-hs256";
    private static final long EXPIRATION = 86400000L; // 24 hours

    private Key getKey() {
        return Keys.hmacShaKeyFor(SECRET.getBytes());
    }

    // ── Auth ─────────────────────────────────────────────────────────────

    public User register(User user) {
        if (repo.existsByUsername(user.getUsername()))
            throw new RuntimeException("Username already exists");
        if (repo.existsByEmail(user.getEmail()))
            throw new RuntimeException("Email already exists");
        if (user.getRole() == null)
            user.setRole(Role.ACCOUNT_HOLDER);
        user.setPassword(passwordEncoder.encode(user.getPassword()));
        return repo.save(user);
    }

    public User login(String username, String password) {
        User user = repo.findByUsername(username)
                .orElseThrow(() -> new RuntimeException("User not found"));
        if (!user.getIsActive())
            throw new RuntimeException("Account is deactivated");
        if (!passwordEncoder.matches(password, user.getPassword()))
            throw new RuntimeException("Invalid password");
        return user;
    }

    public String generateToken(User user) {
        return Jwts.builder()
                .setSubject(user.getUsername())
                .claim("role", user.getRole().name())
                .claim("userId", user.getId())
                .setIssuedAt(new Date())
                .setExpiration(new Date(System.currentTimeMillis() + EXPIRATION))
                .signWith(getKey(), SignatureAlgorithm.HS256)
                .compact();
    }

    public User getUserFromToken(String token) {
        try {
            Claims claims = Jwts.parserBuilder()
                    .setSigningKey(getKey()).build()
                    .parseClaimsJws(token).getBody();
            return repo.findByUsername(claims.getSubject()).orElse(null);
        } catch (Exception e) {
            return null;
        }
    }

    public boolean validateToken(String token) {
        try {
            Jwts.parserBuilder().setSigningKey(getKey()).build().parseClaimsJws(token);
            return true;
        } catch (Exception e) {
            return false;
        }
    }

    public void changePassword(String username, String currentPassword, String newPassword) {
        User user = repo.findByUsername(username)
                .orElseThrow(() -> new RuntimeException("User not found"));
        if (!passwordEncoder.matches(currentPassword, user.getPassword()))
            throw new RuntimeException("Current password is incorrect");
        user.setPassword(passwordEncoder.encode(newPassword));
        repo.save(user);
    }

    // ── User management ──────────────────────────────────────────────────

    public List<User> getAllUsers() {
        return repo.findAll();
    }

    public User getUserById(Long id) {
        return repo.findById(id).orElseThrow(() -> new RuntimeException("User not found"));
    }

    // Search by name, username or email
    public List<User> searchUsers(String name) {
        return repo.searchByName(name);
    }

    // Filter by role
    public List<User> getUsersByRole(Role role) {
        return repo.findByRole(role);
    }

    public User updateUser(Long id, User updatedUser) {
        User existing = repo.findById(id)
                .orElseThrow(() -> new RuntimeException("User not found"));
        if (updatedUser.getFirstName() != null) existing.setFirstName(updatedUser.getFirstName());
        if (updatedUser.getLastName()  != null) existing.setLastName(updatedUser.getLastName());
        if (updatedUser.getPhone()     != null) existing.setPhone(updatedUser.getPhone());
        if (updatedUser.getAddress()   != null) existing.setAddress(updatedUser.getAddress());
        if (updatedUser.getEmail()     != null) existing.setEmail(updatedUser.getEmail());
        return repo.save(existing);
    }

    public User activateUser(Long id) {
        User user = repo.findById(id).orElseThrow(() -> new RuntimeException("User not found"));
        user.setIsActive(true);
        return repo.save(user);
    }

    public User deactivateUser(Long id) {
        User user = repo.findById(id).orElseThrow(() -> new RuntimeException("User not found"));
        user.setIsActive(false);
        return repo.save(user);
    }

    public User changeRole(Long id, Role newRole) {
        User user = repo.findById(id).orElseThrow(() -> new RuntimeException("User not found"));
        user.setRole(newRole);
        return repo.save(user);
    }

    public void deleteAllUsers() {
        repo.deleteAll();
    }

    public void deleteUser(Long id) {
        repo.deleteById(id);
    }
}