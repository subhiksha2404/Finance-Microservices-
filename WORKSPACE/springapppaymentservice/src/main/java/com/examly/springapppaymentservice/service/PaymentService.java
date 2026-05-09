package com.examly.springapppaymentservice.service;

import java.security.Key;
import java.util.Date;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import com.examly.springapppaymentservice.model.Payment;
import com.examly.springapppaymentservice.repository.PaymentRepository;

import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;

@Service
public class PaymentService {

    @Autowired
    private PaymentRepository repo;

    @Autowired
    private RestTemplate restTemplate;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Value("${account.service.url}")
    private String accountServiceUrl;

    @Value("${transaction.service.url}")
    private String transactionServiceUrl;

    private static final String SECRET = "finance-secret-key-which-is-long-enough-for-hs256";

    private Key getKey() {
        return Keys.hmacShaKeyFor(SECRET.getBytes());
    }

    private String generateInternalToken() {
        return Jwts.builder()
                .setClaims(Map.of("role", "ADMIN"))
                .setIssuedAt(new Date())
                .setExpiration(new Date(System.currentTimeMillis() + 3600000))
                .signWith(getKey())
                .compact();
    }

    public List<Payment> getAll() {
        return repo.findAll();
    }

    public Payment create(Payment payment) {
        if (payment.getPaymentStatus() == null) {
            payment.setPaymentStatus("PENDING");
        }
        Payment saved = repo.save(payment);

        try {
            String paymentType = payment.getPaymentType();
            if ("INITIAL_PAYMENT".equalsIgnoreCase(paymentType) || paymentType == null) {
                creditAccount(payment.getAccountId(), payment.getAmount());
                createTransaction(payment.getAccountId(), payment.getUserId(), "DEPOSIT", payment.getAmount(), payment.getDescription());
            } else {
                debitAccount(payment.getAccountId(), payment.getAmount());
                createTransaction(payment.getAccountId(), payment.getUserId(), "PAYMENT", payment.getAmount(), payment.getDescription());
            }
            saved.setPaymentStatus("COMPLETED");
            saved = repo.save(saved);
        } catch (Exception e) {
            e.printStackTrace();
        }

        return saved;
    }

    private void creditAccount(Long accountId, Double amount) {
        if (accountId == null || amount == null || amount <= 0) return;
        String url = accountServiceUrl + "/api/accounts/" + accountId + "/credit";
        HttpHeaders headers = new HttpHeaders();
        headers.set("Authorization", "Bearer " + generateInternalToken());
        HttpEntity<Map<String, Double>> request = new HttpEntity<>(Map.of("amount", amount), headers);
        restTemplate.exchange(url, HttpMethod.POST, request, Object.class);
    }

    private void debitAccount(Long accountId, Double amount) {
        if (accountId == null || amount == null || amount <= 0) return;
        String url = accountServiceUrl + "/api/accounts/" + accountId + "/debit";
        HttpHeaders headers = new HttpHeaders();
        headers.set("Authorization", "Bearer " + generateInternalToken());
        HttpEntity<Map<String, Double>> request = new HttpEntity<>(Map.of("amount", amount), headers);
        restTemplate.exchange(url, HttpMethod.POST, request, Object.class);
    }

    private void createTransaction(Long accountId, Long userId, String type, Double amount, String description) {
        if (accountId == null || amount == null || amount <= 0) return;
        String url = transactionServiceUrl + "/api/transactions";
        HttpHeaders headers = new HttpHeaders();
        headers.set("Authorization", "Bearer " + generateInternalToken());
        Map<String, Object> payload = new HashMap<>();
        payload.put("accountId", accountId);
        payload.put("userId", userId);
        payload.put("transactionType", type);
        payload.put("amount", amount);
        payload.put("description", description);
        payload.put("status", "COMPLETED");
        HttpEntity<Object> request = new HttpEntity<>(payload, headers);
        restTemplate.exchange(url, HttpMethod.POST, request, Object.class);
    }

    public Payment getById(Long id) {
        Payment p = repo.findById(id).orElse(new Payment());
        return p;
    }

    public List<Payment> getByUser(Long userId) {
        return repo.findByUserId(userId);
    }

    public List<Payment> getByAccount(Long accountId) {
        return repo.findByAccountId(accountId);
    }

    public Payment update(Long id, Payment updated) {
        Payment p = repo.findById(id).orElse(new Payment());
        p.setAmount(updated.getAmount());
        p.setPaymentMethod(updated.getPaymentMethod());
        p.setPaymentStatus(updated.getPaymentStatus());
        return repo.save(p);
    }

    public Payment updateStatus(Long id, String status) {
        Payment p = repo.findById(id).orElse(new Payment());
        p.setPaymentStatus(status);
        return repo.save(p);
    }

    public void deleteAllPayments() {
        jdbcTemplate.execute("ALTER TABLE payments AUTO_INCREMENT = 1");
        repo.deleteAll();
    }
}