package com.examly.springapptransactionservice.controller;

import java.security.Key;
import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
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
import org.springframework.web.bind.annotation.RestController;

import com.examly.springapptransactionservice.model.Transaction;
import com.examly.springapptransactionservice.service.TransactionService;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;

@RestController
@RequestMapping("/api/transactions")
public class TransactionController {

    @Autowired
    private TransactionService service;

    // @Autowired
    // private JwtUtil jwtUtil;
    private static final String SECRET = "finance-secret-key-which-is-long-enough-for-hs256";

    private Key getKey() {
        return Keys.hmacShaKeyFor(SECRET.getBytes());
    }

    private String extractRole(String header) {
        if (header == null || !header.startsWith("Bearer"))
            return null;
        try {
            Claims claims = Jwts.parserBuilder().setSigningKey(getKey()).build().parseClaimsJws(header.substring(7))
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
            @RequestBody Transaction t) {
        String role = extractRole(header);
        if (!("ADMIN".equals(role) || "ACCOUNT_HOLDER".equals(role))) {
            return ResponseEntity.status(403).body("Forbidden");
        }
        return ResponseEntity.status(HttpStatus.CREATED).body(service.create(t));
    }

    @GetMapping("/{id}")
    public ResponseEntity<?> getById(@PathVariable Long id) {
        Transaction t = service.getById(id);
        if (t == null)
            return ResponseEntity.status(404).body("Not found");
        return ResponseEntity.ok(t);
    }

    @GetMapping("/account/{accountId}")
    public ResponseEntity<List<Transaction>> getByAccount(@PathVariable Long accountId) {
        return ResponseEntity.ok(service.getByAccount(accountId));
    }

    @GetMapping("/user/{userId}")
    public ResponseEntity<List<Transaction>> getByUser(@PathVariable Long userId) {
        return ResponseEntity.ok(service.getByUSer(userId));
    }

    @PutMapping("/{id}/status")
    public ResponseEntity<?> updateStatus(@RequestHeader(value = "Authorization", required = false) String header,
            @PathVariable Long id, @RequestBody Map<String, String> body) {
        String role = extractRole(header);
        if (!("ADMIN".equals(role) || "FINANCE_MANAGER".equals(role))) {
            return ResponseEntity.status(403).body("Forbidden");
        }
        Transaction updated = service.updateStatus(id, body.get("status"));
        if (updated == null)
            return ResponseEntity.status(404).body("Not found");
        return ResponseEntity.ok(updated);

    }

    @DeleteMapping("/all")
    public ResponseEntity<?> deleteAll(@RequestHeader(value = "Authorization", required = false) String header) {
        String role = extractRole(header);
        if (!("ADMIN".equals(role) || "FINANCE_MANAGER".equals(role))) {
            return ResponseEntity.status(403).body("Forbidden");
        }
        service.deleteAllTransactions();
        return ResponseEntity.ok(Map.of("message", "All transactions deleted"));
    }
}
