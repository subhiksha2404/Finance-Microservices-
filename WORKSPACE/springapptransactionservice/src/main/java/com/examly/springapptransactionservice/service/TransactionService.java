package com.examly.springapptransactionservice.service;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import com.examly.springapptransactionservice.model.Transaction;
import com.examly.springapptransactionservice.repository.TransactionRepository;

@Service
public class TransactionService {

    @Autowired
    private TransactionRepository repo;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    public List<Transaction> getAll() {
        return repo.findAll();
    }

    public Transaction create(Transaction t) {
        if (t.getStatus() == null) {
            t.setStatus("PENDING");
        }
        return repo.save(t);
    }

    public Transaction getById(Long id) {
        return repo.findById(id).orElse(null);
    }

    public List<Transaction> getByAccount(Long accountId) {
        return repo.findByAccountId(accountId);
    }

    public List<Transaction> getByUSer(Long userId) {
        return repo.findByUserId(userId);
    }

    public Transaction updateStatus(Long id, String status) {
        Transaction t = repo.findById(id).orElse(null);
        if (t != null) {
            t.setStatus(status);
            return repo.save(t);
        }
        return null;
    }

    public void deleteAllTransactions() {
        jdbcTemplate.execute("ALTER TABLE transactions AUTO_INCREMENT = 1");
        repo.deleteAll();
    }
}