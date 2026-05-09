package com.examly.springappuserservice.controller;

import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.examly.springappuserservice.dto.LoginRequest;
import com.examly.springappuserservice.dto.LoginResponse;
import com.examly.springappuserservice.model.User;
import com.examly.springappuserservice.service.UserService;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    @Autowired
    private UserService service;

    // ─────────────────────────────────────────────
    // POST /api/auth/register
    // ─────────────────────────────────────────────
    @PostMapping("/register")
    public ResponseEntity<?> register(@RequestBody User user) {
        try {
            User saved = service.register(user);
            Map<String, Object> response = new HashMap<>();
            response.put("message", "User registered successfully");
            response.put("user", saved);
            return ResponseEntity.status(HttpStatus.CREATED).body(response);
        } catch (RuntimeException e) {
            Map<String, String> err = new HashMap<>();
            err.put("message", e.getMessage());
            return ResponseEntity.status(HttpStatus.CONFLICT).body(err);
        }
    }

    // ─────────────────────────────────────────────
    // POST /api/auth/login
    // ─────────────────────────────────────────────
    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody LoginRequest req) {
        try {
            User user = service.login(req.getUsername(), req.getPassword());
            String token = service.generateToken(user);
            LoginResponse response = new LoginResponse(token, "Bearer", UUID.randomUUID().toString(), user);
            return ResponseEntity.ok(response);
        } catch (RuntimeException e) {
            Map<String, String> err = new HashMap<>();
            err.put("message", "Invalid credentials");
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(err);
        }
    }

    // ─────────────────────────────────────────────
    // POST /api/auth/validate
    // ─────────────────────────────────────────────
    @PostMapping("/validate")
    public ResponseEntity<?> validate(@RequestBody Map<String, String> body) {
        String token = body.get("token");
        boolean valid = token != null && service.validateToken(token);
        Map<String, Object> response = new HashMap<>();
        response.put("valid", valid);
        if (valid) {
            User user = service.getUserFromToken(token);
            response.put("user", user);
        }
        return ResponseEntity.ok(response);
    }

    // ─────────────────────────────────────────────
    // POST /api/auth/refresh
    // ─────────────────────────────────────────────
    @PostMapping("/refresh")
    public ResponseEntity<?> refresh(
            @RequestBody(required = false) Map<String, String> body,
            @RequestHeader(value = "Authorization", required = false) String auth) {
        try {
            String token = null;
            if (body != null)
                token = body.get("token");
            if (token == null && auth != null && auth.startsWith("Bearer ")) {
                token = auth.substring(7);
            }
            if (token == null || !service.validateToken(token)) {
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                        .body(Map.of("message", "Invalid or missing token"));
            }
            User user = service.getUserFromToken(token);
            String newToken = service.generateToken(user);
            Map<String, Object> response = new HashMap<>();
            response.put("token", newToken);
            response.put("type", "Bearer");
            response.put("user", user);
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("message", "Token refresh failed"));
        }
    }

    // ─────────────────────────────────────────────
    // POST /api/auth/change-password
    // ─────────────────────────────────────────────
    @PostMapping("/change-password")
    public ResponseEntity<?> changePassword(
            @RequestBody Map<String, String> body,
            @RequestHeader(value = "Authorization", required = false) String auth) {
        try {
            String username = body.get("username");
            String currentPassword = body.get("currentPassword");
            String newPassword = body.get("newPassword");

            // Also accept token-based username resolution
            if (username == null && auth != null && auth.startsWith("Bearer ")) {
                User user = service.getUserFromToken(auth.substring(7));
                if (user != null)
                    username = user.getUsername();
            }

            service.changePassword(username, currentPassword, newPassword);
            return ResponseEntity.ok(Map.of("message", "Password changed successfully"));
        } catch (RuntimeException e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(Map.of("message", e.getMessage()));
        }
    }
}