package com.examly.springappuserservice.controller;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.examly.springappuserservice.model.Role;
import com.examly.springappuserservice.model.User;
import com.examly.springappuserservice.service.UserService;

@RestController
@RequestMapping("/api/users")
public class UserController {

    @Autowired
    private UserService service;

    // ── Resolve caller from JWT ──
    private User getCaller(HttpHeaders headers) {
        String auth = headers.getFirst("Authorization");
        if (auth == null || !auth.startsWith("Bearer ")) return null;
        return service.getUserFromToken(auth.replace("Bearer ", ""));
    }

    private boolean isAdminOrManager(User caller) {
        return caller != null &&
               (caller.getRole() == Role.ADMIN || caller.getRole() == Role.FINANCE_MANAGER);
    }

    // GET /api/users
    @GetMapping
    public ResponseEntity<?> getAllUsers(@RequestHeader HttpHeaders headers) {
        User caller = getCaller(headers);
        if (!isAdminOrManager(caller)) return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        return ResponseEntity.ok(service.getAllUsers());
    }

    // GET /api/users/{id}
    @GetMapping("/{id}")
    public ResponseEntity<?> getUserById(@PathVariable Long id,
                                         @RequestHeader HttpHeaders headers) {
        User caller = getCaller(headers);
        if (caller == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        if (caller.getRole() == Role.ADMIN || caller.getId().equals(id))
            return ResponseEntity.ok(service.getUserById(id));
        return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
    }

    // GET /api/users/search?name=...
    @GetMapping("/search")
    public ResponseEntity<?> searchUsers(@RequestParam String name,
                                          @RequestHeader HttpHeaders headers) {
        User caller = getCaller(headers);
        if (!isAdminOrManager(caller)) return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        return ResponseEntity.ok(service.searchUsers(name));
    }

    // GET /api/users/role/{role}
    @GetMapping("/role/{role}")
    public ResponseEntity<?> getUsersByRole(@PathVariable String role,
                                             @RequestHeader HttpHeaders headers) {
        User caller = getCaller(headers);
        if (!isAdminOrManager(caller)) return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        try {
            Role r = Role.valueOf(role.toUpperCase());
            return ResponseEntity.ok(service.getUsersByRole(r));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body("Invalid role: " + role);
        }
    }

    // PUT /api/users/{id}
    @PutMapping("/{id}")
    public ResponseEntity<?> updateUser(@PathVariable Long id,
                                         @RequestBody User updatedUser,
                                         @RequestHeader HttpHeaders headers) {
        User caller = getCaller(headers);
        if (caller == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        if (caller.getRole() == Role.ADMIN || caller.getId().equals(id))
            return ResponseEntity.ok(service.updateUser(id, updatedUser));
        return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
    }

    // PUT /api/users/{id}/profile
    @PutMapping("/{id}/profile")
    public ResponseEntity<?> updateUserProfile(@PathVariable Long id,
                                                @RequestBody User updatedUser,
                                                @RequestHeader HttpHeaders headers) {
        User caller = getCaller(headers);
        if (caller == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        // Admin, Finance Manager, or self can update profile
        if (caller.getRole() == Role.ADMIN || caller.getRole() == Role.FINANCE_MANAGER || caller.getId().equals(id))
            return ResponseEntity.ok(service.updateUser(id, updatedUser));
        return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
    }

    // PUT /api/users/{id}/role  — ADMIN only
    @PutMapping("/{id}/role")
    public ResponseEntity<?> changeRole(@PathVariable Long id,
                                         @RequestBody java.util.Map<String, String> body,
                                         @RequestHeader HttpHeaders headers) {
        User caller = getCaller(headers);
        if (caller == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        if (caller.getRole() != Role.ADMIN) return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        try {
            Role newRole = Role.valueOf(body.get("role").toUpperCase());
            return ResponseEntity.ok(service.changeRole(id, newRole));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body("Invalid role");
        }
    }

    // POST /api/users/{id}/activate — ADMIN only
    @PostMapping("/{id}/activate")
    public ResponseEntity<?> activateUser(@PathVariable Long id,
                                           @RequestHeader HttpHeaders headers) {
        User caller = getCaller(headers);
        if (caller == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        if (caller.getRole() != Role.ADMIN) return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        try {
            return ResponseEntity.ok(service.activateUser(id));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body("User not found");
        }
    }

// DELETE /api/users/{id}  — used as "deactivate" per SRS
    @DeleteMapping("/{id}")
    public ResponseEntity<?> deactivateUser(@PathVariable Long id,
                                            @RequestHeader HttpHeaders headers) {
        User caller = getCaller(headers);
        if (caller == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        if (caller.getRole() != Role.ADMIN) return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        try {
            return ResponseEntity.ok(service.deactivateUser(id));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body("User not found");
        }
    }

    // DELETE /api/users/{id}/delete  — ADMIN only
    @DeleteMapping("/{id}/delete")
    public ResponseEntity<?> deleteUser(@PathVariable Long id,
                                        @RequestHeader HttpHeaders headers) {
        User caller = getCaller(headers);
        if (caller == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        if (caller.getRole() != Role.ADMIN) return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        try {
            service.deleteUser(id);
            return ResponseEntity.ok(java.util.Map.of("message", "User deleted"));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body("User not found");
        }
    }

    // DELETE /api/users/all — ADMIN only
    @DeleteMapping("/all")
    public ResponseEntity<?> deleteAllUsers(@RequestHeader HttpHeaders headers) {
        User caller = getCaller(headers);
        if (caller == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        if (caller.getRole() != Role.ADMIN) return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        service.deleteAllUsers();
        return ResponseEntity.ok(java.util.Map.of("message", "All users deleted"));
    }
}