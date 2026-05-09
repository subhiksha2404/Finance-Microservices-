package com.examly.springappaccountservice.service;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.examly.springappaccountservice.model.Account;
import com.examly.springappaccountservice.model.AccountRequest;
import com.examly.springappaccountservice.model.enums.AccountType;
import com.examly.springappaccountservice.model.enums.RequestStatus;
import com.examly.springappaccountservice.repository.AccountRepository;
import com.examly.springappaccountservice.repository.AccountRequestRepository;

@Service
public class AccountRequestService {

    @Autowired
    private AccountRequestRepository repo;

    @Autowired
    private AccountRepository accountRepository;

    public AccountRequest submitAccountRequest(Long userId,
            AccountType accountType,
            BigDecimal initialDeposit,
            String accountPurpose,
            String documentPath,
            String documentName) {

        AccountRequest req = new AccountRequest();
        req.setUserId(userId);
        req.setAccountType(accountType.toString());
        req.setInitialDeposit(initialDeposit);
        req.setAccountPurpose(accountPurpose);
        req.setDocumentPath(documentPath);
        req.setDocumentName(documentName);
        req.setStatus(RequestStatus.PENDING);
        req.setCreatedAt(LocalDateTime.now());
        return repo.save(req);
    }

    public AccountRequest approveAccountRequest(Long id, Long reviewerId, String reviewNotes) {
        AccountRequest req = repo.findById(id).orElseThrow(() -> new RuntimeException("Request not found"));
        req.setStatus(RequestStatus.APPROVED);
        req.setReviewedBy(reviewerId);
        req.setReviewNotes(reviewNotes);
        req.setReviewedAt(LocalDateTime.now());

        Account account = new Account();
        account.setUserId(req.getUserId());
        account.setAccountType(req.getAccountType());
        account.setBalance(req.getInitialDeposit() != null ? req.getInitialDeposit() : java.math.BigDecimal.ZERO);
        account.setStatus("ACTIVE");
        account.setPinGenerated(false);

        // Generate a 12-digit account number
        String accNo = String.valueOf((long) (Math.random() * 900000000000L) + 100000000000L);
        account.setAccountNumber(accNo);
        account.setCreatedAt(LocalDateTime.now());
        account.setUpdatedAt(LocalDateTime.now());

        Account saved = accountRepository.save(account);
        req.setApprovedAccountId(saved.getAccountId());
        return repo.save(req);
    }

    public AccountRequest rejectAccountRequest(Long requestId, Long reviewerId, String reviewNotes) {
        AccountRequest req = repo.findById(requestId).orElseThrow(() -> new RuntimeException("Request not found"));
        req.setStatus(RequestStatus.REJECTED);
        req.setReviewedBy(reviewerId);
        req.setReviewNotes(reviewNotes);
        req.setReviewedAt(LocalDateTime.now());
        return repo.save(req);

    }

    public List<AccountRequest> getAccountRequests(Long userId) {
        return repo.findByUserId(userId);
    }

    public List<AccountRequest> getPendingAccountRequests() {
        return repo.findByStatus(RequestStatus.PENDING);
    }

    public List<AccountRequest> getAllAccountRequests() {
        return repo.findAll();
    }

    public AccountRequest getAccountRequestById(Long id) {
        return repo.findById(id).orElseThrow(() -> new RuntimeException("Request not found"));
    }

    public void deleteAllAccountRequests() {
        repo.deleteAll();
    }
}

// package com.examly.springappaccountservice.service;

// import java.math.BigDecimal;
// import java.time.LocalDateTime;
// import java.util.List;

// import org.springframework.beans.factory.annotation.Autowired;
// import org.springframework.stereotype.Service;

// import com.examly.springappaccountservice.model.Account;
// import com.examly.springappaccountservice.model.AccountRequest;
// import com.examly.springappaccountservice.model.enums.AccountType;
// import com.examly.springappaccountservice.model.enums.RequestStatus;
// import com.examly.springappaccountservice.repository.AccountRepository;
// import
// com.examly.springappaccountservice.repository.AccountRequestRepository;

// @Service
// public class AccountRequestService {

// @Autowired
// private AccountRequestRepository repo;

// @Autowired
// private AccountRepository accountRepository;

// public AccountRequest submitAccountRequest(Long userId,
// AccountType accountType,
// BigDecimal initialDeposit,
// String accountPurpose,
// String documentPath,
// String documentName) {

// AccountRequest req = new AccountRequest();
// req.setUserId(userId);
// req.setAccountType(accountType.toString());
// req.setInitialDeposit(initialDeposit);
// req.setAccountPurpose(accountPurpose);
// req.setDocumentPath(documentPath);
// req.setDocumentName(documentName);
// req.setStatus(RequestStatus.PENDING);
// req.setCreatedAt(LocalDateTime.now());
// return repo.save(req);
// }

// public AccountRequest approveAccountRequest(Long id, Long reviewerId, String
// reviewNotes) {
// AccountRequest req = repo.findById(id).orElseThrow(() -> new
// RuntimeException("Request not found"));
// req.setStatus(RequestStatus.APPROVED);
// req.setReviewedBy(reviewerId);
// req.setReviewNotes(reviewNotes);
// req.setReviewedAt(LocalDateTime.now());

// Account account = new Account();
// account.setUserId(req.getUserId());
// account.setAccountType(req.getAccountType());
// account.setBalance(req.getInitialDeposit());

// String accNo = String.valueOf((long) (Math.random() * 900000000000L) +
// 100000000000L);
// account.setAccountNumber(accNo);
// account.setCreatedAt(LocalDateTime.now());
// account.setUpdatedAt(LocalDateTime.now());

// Account saved = accountRepository.save(account);
// req.setApprovedAccountId(saved.getAccountId());
// return repo.save(req);
// }

// public AccountRequest rejectAccountRequest(Long requestId, Long reviewerId,
// String reviewNotes) {
// AccountRequest req = repo.findById(requestId).orElseThrow(() -> new
// RuntimeException("Request not found"));
// req.setStatus(RequestStatus.REJECTED);
// req.setReviewedBy(reviewerId);
// req.setReviewNotes(reviewNotes);
// req.setReviewedAt(LocalDateTime.now());
// return repo.save(req);

// }

// public List<AccountRequest> getAccountRequests(Long userId) {
// return repo.findByUserId(userId);
// }

// public List<AccountRequest> getPendingAccountRequests() {
// return repo.findByStatus(RequestStatus.PENDING);
// }

// public List<AccountRequest> getAllAccountRequests() {
// return repo.findAll();
// }

// public AccountRequest getAccountRequestById(Long id) {
// return repo.findById(id).orElseThrow(() -> new RuntimeException("Request not
// found"));
// }

// public void deleteAllAccountRequests() {
// repo.deleteAll();
// }
// }
