package com.examly.springappaccountservice.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.examly.springappaccountservice.model.Account;

public interface AccountRepository extends JpaRepository<Account, Long> {

    List<Account> findByUserId(Long userId);

    // @Query("Select a from Account a where a.status='ACTIVE'")
    // List<Account> findActiveAccounts();

    List<Account> findByStatus(String string);

}
