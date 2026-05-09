package com.examly.springapppaymentservice.controller;

import java.security.Key;
import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.examly.springapppaymentservice.model.Payment;
import com.examly.springapppaymentservice.service.PaymentService;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;

@RestController
@RequestMapping("/api/payments")
public class PaymentController {

    @Autowired
    private PaymentService service;

    private static final String SECRET = "finance-secret-key-which-is-long-enough-for-hs256";

    private Key getKey() {
        return Keys.hmacShaKeyFor(SECRET.getBytes());
    }

    private String extractRole(String header) {
        if (header == null || !header.startsWith("Bearer"))
            return null;
        String token = header.substring(7);
        try {
            Claims claims = Jwts.parserBuilder().setSigningKey(getKey()).build().parseClaimsJws(token)
                    .getBody();
            return claims.get("role", String.class);
        } catch (Exception e) {
            return null;
        }
    }

    @GetMapping
    public ResponseEntity<?> getAll(@RequestHeader(value = "Authorization", required = false) String header) {
        String role = extractRole(header);
        if (!("ADMIN".equals(role) || "FINANCE_MANAGER".equals(role))) {
            return ResponseEntity.status(403).body("Forbidden");
        }
        return ResponseEntity.ok(service.getAll());
    }

    @PostMapping
    public ResponseEntity<?> create(@RequestHeader(value = "Authorization", required = false) String header,
            @RequestBody Payment payment) {
        String role = extractRole(header);
        if (!("ADMIN".equals(role) || "FINANCE_MANAGER".equals(role) || "ACCOUNT_HOLDER".equals(role))) {
            return ResponseEntity.status(403).body("Forbidden");
        }
        return ResponseEntity.status(201).body(service.create(payment));
    }

    @GetMapping("/{id}")
    public ResponseEntity<?> getById(@PathVariable Long id) {
        Payment p = service.getById(id);
        if (p == null || p.getId() == null)
            return ResponseEntity.status(404).body("Not found");
        return ResponseEntity.ok(p);
    }

    @GetMapping("/user/{userId}")
    public ResponseEntity<List<Payment>> getByUser(@PathVariable Long userId) {
        return ResponseEntity.ok(service.getByUser(userId));
    }

    @GetMapping("/account/{accountId}")
    public ResponseEntity<List<Payment>> getByAccount(@PathVariable Long accountId) {
        return ResponseEntity.ok(service.getByAccount(accountId));
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> update(@RequestHeader(value = "Authorization", required = false) String header,
            @PathVariable Long id, @RequestBody Payment payment) {
        String role = extractRole(header);
        if (!("ADMIN".equals(role) || "FINANCE_MANAGER".equals(role))) {
            return ResponseEntity.status(403).body("Forbidden");
        }

        return ResponseEntity.ok(service.update(id, payment));
    }

    @PutMapping("/{id}/status")
    public ResponseEntity<?> updateStatus(@RequestHeader(value = "Authorization", required = false) String header,
            @PathVariable Long id, @RequestBody Map<String, String> body) {
        String role = extractRole(header);
        if (!("ADMIN".equals(role) || "FINANCE_MANAGER".equals(role))) {
            return ResponseEntity.status(403).body("Forbidden");
        }

        return ResponseEntity.ok(service.updateStatus(id, body.get("status")));
    }

    @DeleteMapping("/all")
    public ResponseEntity<?> deleteAll(@RequestHeader(value = "Authorization", required = false) String header) {
        String role = extractRole(header);
        if (!("ADMIN".equals(role) || "FINANCE_MANAGER".equals(role))) {
            return ResponseEntity.status(403).body("Forbidden");
        }
        service.deleteAllPayments();
        return ResponseEntity.ok(Map.of("message", "All payments deleted"));
    }
}
