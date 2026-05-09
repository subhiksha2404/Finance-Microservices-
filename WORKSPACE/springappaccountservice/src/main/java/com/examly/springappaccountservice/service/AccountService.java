package com.examly.springappaccountservice.service;

import java.math.BigDecimal;
import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;

import com.examly.springappaccountservice.model.Account;
import com.examly.springappaccountservice.repository.AccountRepository;

@Service
public class AccountService {

    @Autowired
    private AccountRepository repository;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    private final BCryptPasswordEncoder pinEncoder = new BCryptPasswordEncoder();

    public Account createAccount(Account account) {
        account.setAccountNumber("ACC" + UUID.randomUUID().toString().replace("-", "").substring(0, 10).toUpperCase());
        if (account.getBalance() == null) {
            account.setBalance(BigDecimal.ZERO);
        }
        if (account.getStatus() == null) {
            account.setStatus("ACTIVE");
        }
        account.setPinGenerated(false);
        account.setCreatedAt(LocalDateTime.now());
        account.setUpdatedAt(LocalDateTime.now());
        return repository.save(account);
    }

    public List<Account> getAllAccounts() {
        return repository.findAll();
    }

    public List<Account> getActiveAccounts() {
        return repository.findByStatus("ACTIVE");
    }

    public Optional<Account> getAccountById(Long id) {
        return repository.findById(id);
    }

    public List<Account> getAccountsByUser(Long userId) {
        return repository.findByUserId(userId);
    }

    public Optional<Account> updateAccount(Long id, Account acc) {
        return repository.findById(id).map(account -> {
            if (acc.getAccountType() != null)
                account.setAccountType(acc.getAccountType());
            if (acc.getStatus() != null)
                account.setStatus(acc.getStatus());
            account.setUpdatedAt(LocalDateTime.now());
            return repository.save(account);
        });
    }

    public BigDecimal getBalance(Long id) {
        Account acc = repository.findById(id)
                .orElseThrow(() -> new RuntimeException("Account not found"));
        return acc.getBalance();
    }

    public Account updateBalance(Long id, BigDecimal newBalance) {
        Account acc = repository.findById(id)
                .orElseThrow(() -> new RuntimeException("Account not found"));
        acc.setBalance(newBalance);
        acc.setUpdatedAt(LocalDateTime.now());
        return repository.save(acc);
    }

    public Map<String, Object> generatePin(Long id) {
        Account acc = repository.findById(id)
                .orElseThrow(() -> new RuntimeException("Account not found"));
        if (Boolean.TRUE.equals(acc.getPinGenerated())) {
            throw new RuntimeException("PIN already generated for this account");
        }
        SecureRandom random = new SecureRandom();
        String pin = String.format("%04d", random.nextInt(10000));
        acc.setPinHash(pinEncoder.encode(pin));
        acc.setPinGenerated(true);
        acc.setUpdatedAt(LocalDateTime.now());
        repository.save(acc);
        return Map.of("message", "PIN generated successfully", "pin", pin);
    }

    public String setPin(Long id, String pin) {
        if (pin == null || !pin.matches("\\d{4,6}")) {
            throw new RuntimeException("PIN must be 4 to 6 numeric digits");
        }
        Account acc = repository.findById(id)
                .orElseThrow(() -> new RuntimeException("Account not found"));
        acc.setPinHash(pinEncoder.encode(pin));
        acc.setPinGenerated(true);
        acc.setUpdatedAt(LocalDateTime.now());
        repository.save(acc);
        return "PIN set successfully";
    }

    public String verifyPin(Long id, String pin) {
        Account acc = repository.findById(id)
                .orElseThrow(() -> new RuntimeException("Account not found"));
        if (!Boolean.TRUE.equals(acc.getPinGenerated()) || acc.getPinHash() == null) {
            throw new RuntimeException("No PIN set for this account");
        }
        if (!pinEncoder.matches(pin, acc.getPinHash())) {
            throw new RuntimeException("Invalid PIN");
        }
        return "PIN verified successfully";
    }

    public String resetPin(Long id) {
        Account acc = repository.findById(id)
                .orElseThrow(() -> new RuntimeException("Account not found"));
        acc.setPinHash(null);
        acc.setPinGenerated(false);
        acc.setUpdatedAt(LocalDateTime.now());
        repository.save(acc);
        return "PIN reset successfully";
    }

    public Account creditBalance(Long id, BigDecimal amount) {
        if (amount.compareTo(BigDecimal.ZERO) <= 0) {
            throw new RuntimeException("Credit amount must be positive");
        }
        Account acc = repository.findById(id)
                .orElseThrow(() -> new RuntimeException("Account not found"));
        BigDecimal current = acc.getBalance() != null ? acc.getBalance() : BigDecimal.ZERO;
        acc.setBalance(current.add(amount));
        acc.setUpdatedAt(LocalDateTime.now());
        return repository.save(acc);
    }

    public Account debitBalance(Long id, BigDecimal amount) {
        if (amount.compareTo(BigDecimal.ZERO) <= 0) {
            throw new RuntimeException("Debit amount must be positive");
        }
        Account acc = repository.findById(id)
                .orElseThrow(() -> new RuntimeException("Account not found"));
        BigDecimal current = acc.getBalance() != null ? acc.getBalance() : BigDecimal.ZERO;
        if (current.compareTo(amount) < 0) {
            throw new RuntimeException("Insufficient balance");
        }
        acc.setBalance(current.subtract(amount));
        acc.setUpdatedAt(LocalDateTime.now());
        return repository.save(acc);
    }

    public void deleteAllAccounts() {
        jdbcTemplate.execute("ALTER TABLE account AUTO_INCREMENT = 1");
        jdbcTemplate.execute("ALTER TABLE account_request AUTO_INCREMENT = 1");
        repository.deleteAll();
    }
}