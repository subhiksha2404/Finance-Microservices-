package com.examly.springappaccountservice.controller;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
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
import org.springframework.web.client.RestTemplate;

import com.examly.springappaccountservice.model.Account;
import com.examly.springappaccountservice.model.AccountRequest;
import com.examly.springappaccountservice.model.enums.AccountType;
import com.examly.springappaccountservice.service.AccountRequestService;
import com.examly.springappaccountservice.service.AccountService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/accounts")
public class AccountController {

    private static final Logger logger = LoggerFactory.getLogger(AccountController.class);

    @Autowired
    private AccountService service;

    @Autowired
    private AccountRequestService accountRequestService;

    @Autowired(required = false)
    private RestTemplate restTemplate;

    /** Send notification. userId=0 = broadcast to all staff (admin/manager) */
    private void sendNotification(Long userId, String title, String message, String type) {
        if (restTemplate == null)
            return;
        try {
            java.util.Map<String, Object> notif = new java.util.HashMap<>();
            notif.put("userId", userId);
            notif.put("title", title);
            notif.put("message", message);
            notif.put("type", type);
            restTemplate.postForObject("http://localhost:8088/api/notifications", notif, Object.class);
        } catch (Exception e) {
            logger.warn("Failed to send notification to userId={}: {}", userId, e.getMessage());
        }
    }

    // ── POST /api/accounts — ADMIN, FINANCE_MANAGER only ──
    @PostMapping
    public ResponseEntity<Account> createAccount(
            @Valid @RequestBody Account account,
            @RequestHeader(value = "role", required = false) String role) {
        if ("ACCOUNT_HOLDER".equals(role)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        }
        try {
            Account created = service.createAccount(account);
            return ResponseEntity.status(HttpStatus.CREATED).body(created);
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).build();
        }
    }

    // ── GET /api/accounts ──
    @GetMapping
    public ResponseEntity<List<Account>> getAllAccounts() {
        return ResponseEntity.ok(service.getAllAccounts());
    }

    // ── DELETE /api/accounts/all — ADMIN only ──
    @DeleteMapping("/all")
    public ResponseEntity<?> deleteAllAccounts(
            @RequestHeader(value = "role", required = false) String role) {
        if ("ACCOUNT_HOLDER".equals(role)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        }
        service.deleteAllAccounts();
        return ResponseEntity.ok(Map.of("message", "All accounts deleted"));
    }

    // ── GET /api/accounts/{id}/balance ──
    @GetMapping("/{id}/balance")
    public ResponseEntity<?> getBalance(@PathVariable Long id) {
        try {
            BigDecimal balance = service.getBalance(id);
            return ResponseEntity.ok(Map.of("balance", balance));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Map.of("message", "Account not found"));
        }
    }

    // ── GET /api/accounts/{id} ──
    @GetMapping("/{id}")
    public ResponseEntity<Account> getAccountById(@PathVariable Long id) {
        return service.getAccountById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    // ── GET /api/accounts/user/{userId} ──
    @GetMapping("/user/{userId}")
    public ResponseEntity<List<Account>> getAccountsByUser(@PathVariable Long userId) {
        return ResponseEntity.ok(service.getAccountsByUser(userId));
    }

    // ── PUT /api/accounts/{id} — ADMIN only ──
    @PutMapping("/{id}")
    public ResponseEntity<?> updateAccount(
            @PathVariable Long id,
            @RequestBody Account account,
            @RequestHeader(value = "role", required = false) String role) {
        if ("ACCOUNT_HOLDER".equals(role)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        }
        return service.updateAccount(id, account)
                .map(updated -> ResponseEntity.ok((Object) updated))
                .orElse(ResponseEntity.notFound().build());
    }

    // ── PIN endpoints ──

    @PostMapping("/{id}/generate-pin")
    public ResponseEntity<Map<String, Object>> generatePin(@PathVariable Long id) {
        try {
            return ResponseEntity.ok(service.generatePin(id));
        } catch (RuntimeException e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(Map.of("message", e.getMessage()));
        }
    }

    @PostMapping("/{id}/set-pin")
    public ResponseEntity<Map<String, String>> setPin(@PathVariable Long id, @RequestBody Map<String, String> body) {
        try {
            return ResponseEntity.ok(Map.of("message", service.setPin(id, body.get("pin"))));
        } catch (RuntimeException e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(Map.of("message", e.getMessage()));
        }
    }

    @PostMapping("/{id}/verify-pin")
    public ResponseEntity<Map<String, String>> verifyPin(@PathVariable Long id, @RequestBody Map<String, String> body) {
        try {
            return ResponseEntity.ok(Map.of("message", service.verifyPin(id, body.get("pin"))));
        } catch (RuntimeException e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(Map.of("message", e.getMessage()));
        }
    }

    @PostMapping("/{id}/reset-pin")
    public ResponseEntity<Map<String, String>> resetPin(@PathVariable Long id) {
        try {
            return ResponseEntity.ok(Map.of("message", service.resetPin(id)));
        } catch (RuntimeException e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(Map.of("message", e.getMessage()));
        }
    }

    @PostMapping("/{id}/credit")
    public ResponseEntity<?> creditBalance(@PathVariable Long id, @RequestBody Map<String, Double> body) {
        try {
            Double amount = body.get("amount");
            if (amount == null || amount <= 0) {
                return ResponseEntity.badRequest().body(Map.of("message", "Invalid amount"));
            }
            return ResponseEntity.ok(service.creditBalance(id, BigDecimal.valueOf(amount)));
        } catch (RuntimeException e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(Map.of("message", e.getMessage()));
        }
    }

    @PostMapping("/{id}/debit")
    public ResponseEntity<?> debitBalance(@PathVariable Long id, @RequestBody Map<String, Double> body) {
        try {
            Double amount = body.get("amount");
            if (amount == null || amount <= 0) {
                return ResponseEntity.badRequest().body(Map.of("message", "Invalid amount"));
            }
            return ResponseEntity.ok(service.debitBalance(id, BigDecimal.valueOf(amount)));
        } catch (RuntimeException e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(Map.of("message", e.getMessage()));
        }
    }

    // ════════════════════════════════════════════════
    // ACCOUNT REQUEST ENDPOINTS
    // ════════════════════════════════════════════════

    @PostMapping("/requests")
    public ResponseEntity<Map<String, String>> submitRequest(@RequestBody Map<String, Object> body) {
        try {
            // Required fields
            Object userIdObj = body.get("userId");
            Object accountTypeObj = body.get("accountType");
            if (userIdObj == null || accountTypeObj == null) {
                logger.error("Submit request failed: missing required fields. Body: {}", body);
                return ResponseEntity.badRequest()
                        .body(Map.of("message", "Missing required fields: userId and accountType"));
            }
            Long userId = Long.valueOf(userIdObj.toString());
            AccountType accountType = AccountType.valueOf(accountTypeObj.toString().toUpperCase());
            // Safe null handling — getOrDefault returns null if key is present but value is
            // null
            Object purposeObj = body.get("accountPurpose");
            String purpose = (purposeObj != null) ? purposeObj.toString().trim() : "";
            if (purpose.length() > 500)
                purpose = purpose.substring(0, 500);

            Object docPathObj = body.get("documentPath");
            String documentPath = (docPathObj != null) ? docPathObj.toString() : null;

            Object docNameObj = body.get("documentName");
            String documentName = (docNameObj != null) ? docNameObj.toString() : null;
            if (documentName != null && documentName.length() > 500)
                documentName = documentName.substring(0, 500);

            AccountRequest req = accountRequestService.submitAccountRequest(
                    userId, accountType, BigDecimal.ZERO, purpose, documentPath, documentName);

            // Notify: userId=0 = broadcast to all admin/manager staff
            sendNotification(0L, "New Account Request",
                    "A new " + accountType + " account request has been submitted. Review it in Account Approval.",
                    "ACCOUNT");
            return ResponseEntity.status(HttpStatus.CREATED)
                    .body(Map.of("message", "Account request submitted successfully"));
        } catch (IllegalArgumentException e) {
            logger.error("Submit request failed: invalid argument. Body: {}", body, e);
            return ResponseEntity.badRequest().body(Map.of("message", "Invalid account type or user ID"));
        } catch (Exception e) {
            logger.error("Submit request failed: unexpected error. Body: {}", body, e);
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(Map.of("message", "Failed to submit request: " + e.getMessage()));
        }
    }

    @GetMapping("/requests")
    public ResponseEntity<List<AccountRequest>> getAllRequests() {
        return ResponseEntity.ok(accountRequestService.getAllAccountRequests());
    }

    @GetMapping("/requests/pending")
    public ResponseEntity<List<AccountRequest>> getPendingRequests() {
        return ResponseEntity.ok(accountRequestService.getPendingAccountRequests());
    }

    @GetMapping("/requests/user/{userId}")
    public ResponseEntity<List<AccountRequest>> getRequestsByUser(@PathVariable Long userId) {
        return ResponseEntity.ok(accountRequestService.getAccountRequests(userId));
    }

    @GetMapping("/requests/{id}")
    public ResponseEntity<AccountRequest> getRequestById(@PathVariable Long id) {
        try {
            return ResponseEntity.ok(accountRequestService.getAccountRequestById(id));
        } catch (Exception e) {
            return ResponseEntity.notFound().build();
        }
    }

    @PutMapping("/requests/{id}/approve")
    public ResponseEntity<AccountRequest> approveRequest(
            @PathVariable Long id,
            @RequestBody(required = false) Map<String, Object> body) {
        try {
            Long reviewerId = (body != null && body.containsKey("reviewerId"))
                    ? Long.valueOf(body.get("reviewerId").toString())
                    : null;
            String notes = (body != null) ? body.getOrDefault("reviewNotes", "").toString() : "";
            AccountRequest approved = accountRequestService.approveAccountRequest(id, reviewerId, notes);
            // Notify account holder their request was approved
            sendNotification(approved.getUserId(), "Account Request Approved",
                    "Your " + approved.getAccountType()
                            + " account request has been approved! Go to My Accounts to set up your PIN.",
                    "ACCOUNT");
            return ResponseEntity.ok(approved);
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).build();
        }
    }

    @PutMapping("/requests/{id}/reject")
    public ResponseEntity<AccountRequest> rejectRequest(
            @PathVariable Long id,
            @RequestBody(required = false) Map<String, Object> body) {
        try {
            Long reviewerId = (body != null && body.containsKey("reviewerId"))
                    ? Long.valueOf(body.get("reviewerId").toString())
                    : null;
            String notes = (body != null) ? body.getOrDefault("reviewNotes", "").toString() : "";
            AccountRequest rejected = accountRequestService.rejectAccountRequest(id, reviewerId, notes);
            // Notify account holder their request was rejected
            sendNotification(rejected.getUserId(), "Account Request Rejected",
                    "Your " + rejected.getAccountType() + " account request was not approved. " +
                            (notes != null && !notes.isEmpty() ? "Reason: " + notes
                                    : "Please contact support for details."),
                    "ACCOUNT");
            return ResponseEntity.ok(rejected);
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).build();
        }
    }

     @DeleteMapping("/requests/all")
     public ResponseEntity<?> deleteAllRequests(
             @RequestHeader(value = "role", required = false) String role) {
         if ("ACCOUNT_HOLDER".equals(role)) {
             return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
         }
         accountRequestService.deleteAllAccountRequests();
         return ResponseEntity.ok(Map.of("message", "All account requests deleted"));
     }

     @GetMapping("/requests/{id}/document")
     public ResponseEntity<byte[]> getRequestDocument(@PathVariable Long id) {
         try {
             AccountRequest request = accountRequestService.getAccountRequestById(id);
             if (request == null || request.getDocumentPath() == null) {
                 return ResponseEntity.notFound().build();
             }
             // Decode base64 document - may include data URL prefix like "data:application/pdf;base64,...."
             String base64Content = request.getDocumentPath();
             if (base64Content.contains(",")) {
                 base64Content = base64Content.substring(base64Content.indexOf(",") + 1);
             }
             byte[] fileContent = java.util.Base64.getDecoder().decode(base64Content);
             String filename = request.getDocumentName() != null ? request.getDocumentName() : "document";
             
             // Determine content type based on file extension or file signature
             String contentType = "application/octet-stream";
             if (filename != null) {
                 String lowerFilename = filename.toLowerCase();
                 if (lowerFilename.endsWith(".pdf")) {
                     contentType = "application/pdf";
                 } else if (lowerFilename.endsWith(".jpg") || lowerFilename.endsWith(".jpeg")) {
                     contentType = "image/jpeg";
                 } else if (lowerFilename.endsWith(".png")) {
                     contentType = "image/png";
                 } else if (lowerFilename.endsWith(".gif")) {
                     contentType = "image/gif";
                 } else if (lowerFilename.endsWith(".webp")) {
                     contentType = "image/webp";
                 } else if (lowerFilename.endsWith(".bmp")) {
                     contentType = "image/bmp";
                 } else if (lowerFilename.endsWith(".svg")) {
                     contentType = "image/svg+xml";
                 } else if (lowerFilename.endsWith(".txt") || lowerFilename.endsWith(".csv")) {
                     contentType = "text/plain";
                 } else if (lowerFilename.endsWith(".json")) {
                     contentType = "application/json";
                 }
             }
             
             return ResponseEntity.ok()
                     .header("Content-Disposition", "attachment; filename=\"" + filename + "\"")
                     .header("Content-Type", contentType)
                     .body(fileContent);
         } catch (IllegalArgumentException e) {
             logger.error("Failed to decode document for request id {}: {}", id, e.getMessage());
             return ResponseEntity.badRequest().build();
         } catch (Exception e) {
             logger.error("Error retrieving document for request id {}: {}", id, e.getMessage(), e);
             return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
         }
     }
 }

// package com.examly.springappaccountservice.controller;

// import java.math.BigDecimal;
// import java.util.List;
// import java.util.Map;

// import org.slf4j.Logger;
// import org.slf4j.LoggerFactory;
// import org.springframework.beans.factory.annotation.Autowired;
// import org.springframework.http.HttpStatus;
// import org.springframework.http.ResponseEntity;
// import org.springframework.web.bind.annotation.DeleteMapping;
// import org.springframework.web.bind.annotation.GetMapping;
// import org.springframework.web.bind.annotation.PathVariable;
// import org.springframework.web.bind.annotation.PostMapping;
// import org.springframework.web.bind.annotation.PutMapping;
// import org.springframework.web.bind.annotation.RequestBody;
// import org.springframework.web.bind.annotation.RequestHeader;
// import org.springframework.web.bind.annotation.RequestMapping;
// import org.springframework.web.bind.annotation.RestController;
// import org.springframework.web.client.RestTemplate;

// import com.examly.springappaccountservice.model.Account;
// import com.examly.springappaccountservice.model.AccountRequest;
// import com.examly.springappaccountservice.model.enums.AccountType;
// import com.examly.springappaccountservice.service.AccountRequestService;
// import com.examly.springappaccountservice.service.AccountService;

// import jakarta.validation.Valid;

// @RestController
// @RequestMapping("/api/accounts")
// public class AccountController {

// private static final Logger logger =
// LoggerFactory.getLogger(AccountController.class);

// @Autowired
// private AccountService service;

// @Autowired
// private AccountRequestService accountRequestService;

// @Autowired(required = false)
// private RestTemplate restTemplate;

// private void sendNotification(Long userId, String title, String message,
// String type) {
// if (restTemplate == null || userId == null)
// return;
// try {
// java.util.Map<String, Object> notif = new java.util.HashMap<>();
// notif.put("userId", userId);
// notif.put("title", title);
// notif.put("message", message);
// notif.put("type", type);
// restTemplate.postForObject("http://localhost:8088/api/notifications", notif,
// Object.class);
// } catch (Exception e) {
// logger.warn("Failed to send notification: {}", e.getMessage());
// }
// }

// // ── POST /api/accounts — ADMIN, FINANCE_MANAGER only ──
// @PostMapping
// public ResponseEntity<Account> createAccount(
// @Valid @RequestBody Account account,
// @RequestHeader(value = "role", required = false) String role) {
// if ("ACCOUNT_HOLDER".equals(role)) {
// return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
// }
// try {
// Account created = service.createAccount(account);
// return ResponseEntity.status(HttpStatus.CREATED).body(created);
// } catch (Exception e) {
// return ResponseEntity.status(HttpStatus.BAD_REQUEST).build();
// }
// }

// // ── GET /api/accounts ──
// @GetMapping
// public ResponseEntity<List<Account>> getAllAccounts() {
// return ResponseEntity.ok(service.getAllAccounts());
// }

// // ── DELETE /api/accounts/all — ADMIN only ──
// @DeleteMapping("/all")
// public ResponseEntity<?> deleteAllAccounts(
// @RequestHeader(value = "role", required = false) String role) {
// if ("ACCOUNT_HOLDER".equals(role)) {
// return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
// }
// service.deleteAllAccounts();
// return ResponseEntity.ok(Map.of("message", "All accounts deleted"));
// }

// // ── GET /api/accounts/{id}/balance ──
// @GetMapping("/{id}/balance")
// public ResponseEntity<?> getBalance(@PathVariable Long id) {
// try {
// BigDecimal balance = service.getBalance(id);
// return ResponseEntity.ok(Map.of("balance", balance));
// } catch (Exception e) {
// return ResponseEntity.status(HttpStatus.NOT_FOUND)
// .body(Map.of("message", "Account not found"));
// }
// }

// // ── GET /api/accounts/{id} ──
// @GetMapping("/{id}")
// public ResponseEntity<Account> getAccountById(@PathVariable Long id) {
// return service.getAccountById(id)
// .map(ResponseEntity::ok)
// .orElse(ResponseEntity.notFound().build());
// }

// // ── GET /api/accounts/user/{userId} ──
// @GetMapping("/user/{userId}")
// public ResponseEntity<List<Account>> getAccountsByUser(@PathVariable Long
// userId) {
// return ResponseEntity.ok(service.getAccountsByUser(userId));
// }

// // ── PUT /api/accounts/{id} — ADMIN only ──
// @PutMapping("/{id}")
// public ResponseEntity<?> updateAccount(
// @PathVariable Long id,
// @RequestBody Account account,
// @RequestHeader(value = "role", required = false) String role) {
// if ("ACCOUNT_HOLDER".equals(role)) {
// return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
// }
// return service.updateAccount(id, account)
// .map(updated -> ResponseEntity.ok((Object) updated))
// .orElse(ResponseEntity.notFound().build());
// }

// // ── PIN endpoints ──

// @PostMapping("/{id}/generate-pin")
// public ResponseEntity<Map<String, Object>> generatePin(@PathVariable Long id)
// {
// try {
// return ResponseEntity.ok(service.generatePin(id));
// } catch (RuntimeException e) {
// return ResponseEntity.status(HttpStatus.BAD_REQUEST)
// .body(Map.of("message", e.getMessage()));
// }
// }

// @PostMapping("/{id}/set-pin")
// public ResponseEntity<Map<String, String>> setPin(@PathVariable Long id,
// @RequestBody Map<String, String> body) {
// try {
// return ResponseEntity.ok(Map.of("message", service.setPin(id,
// body.get("pin"))));
// } catch (RuntimeException e) {
// return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(Map.of("message",
// e.getMessage()));
// }
// }

// @PostMapping("/{id}/verify-pin")
// public ResponseEntity<Map<String, String>> verifyPin(@PathVariable Long id,
// @RequestBody Map<String, String> body) {
// try {
// return ResponseEntity.ok(Map.of("message", service.verifyPin(id,
// body.get("pin"))));
// } catch (RuntimeException e) {
// return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(Map.of("message",
// e.getMessage()));
// }
// }

// @PostMapping("/{id}/reset-pin")
// public ResponseEntity<Map<String, String>> resetPin(@PathVariable Long id) {
// try {
// return ResponseEntity.ok(Map.of("message", service.resetPin(id)));
// } catch (RuntimeException e) {
// return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(Map.of("message",
// e.getMessage()));
// }
// }

// @PostMapping("/{id}/credit")
// public ResponseEntity<?> creditBalance(@PathVariable Long id, @RequestBody
// Map<String, Double> body) {
// try {
// Double amount = body.get("amount");
// if (amount == null || amount <= 0) {
// return ResponseEntity.badRequest().body(Map.of("message", "Invalid amount"));
// }
// return ResponseEntity.ok(service.creditBalance(id,
// BigDecimal.valueOf(amount)));
// } catch (RuntimeException e) {
// return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(Map.of("message",
// e.getMessage()));
// }
// }

// @PostMapping("/{id}/debit")
// public ResponseEntity<?> debitBalance(@PathVariable Long id, @RequestBody
// Map<String, Double> body) {
// try {
// Double amount = body.get("amount");
// if (amount == null || amount <= 0) {
// return ResponseEntity.badRequest().body(Map.of("message", "Invalid amount"));
// }
// return ResponseEntity.ok(service.debitBalance(id,
// BigDecimal.valueOf(amount)));
// } catch (RuntimeException e) {
// return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(Map.of("message",
// e.getMessage()));
// }
// }

// // ════════════════════════════════════════════════
// // ACCOUNT REQUEST ENDPOINTS
// // ════════════════════════════════════════════════

// @PostMapping("/requests")
// public ResponseEntity<Map<String, String>> submitRequest(@RequestBody
// Map<String, Object> body) {
// try {
// // Required fields
// Object userIdObj = body.get("userId");
// Object accountTypeObj = body.get("accountType");
// if (userIdObj == null || accountTypeObj == null) {
// logger.error("Submit request failed: missing required fields. Body: {}",
// body);
// return ResponseEntity.badRequest()
// .body(Map.of("message", "Missing required fields: userId and accountType"));
// }
// Long userId = Long.valueOf(userIdObj.toString());
// AccountType accountType =
// AccountType.valueOf(accountTypeObj.toString().toUpperCase());

// // Safe null handling — getOrDefault returns null if key is present but value
// is
// // null
// Object purposeObj = body.get("accountPurpose");
// String purpose = (purposeObj != null) ? purposeObj.toString().trim() : "";
// // Truncate purpose to 500 chars max to match DB column
// if (purpose.length() > 500)
// purpose = purpose.substring(0, 500);

// // documentPath is a base64 string — cast safely, never use getOrDefault
// Object docPathObj = body.get("documentPath");
// String documentPath = (docPathObj != null) ? docPathObj.toString() : null;

// // documentName — truncate to 255 chars to match DB column
// Object docNameObj = body.get("documentName");
// String documentName = (docNameObj != null) ? docNameObj.toString() : null;
// if (documentName != null && documentName.length() > 255)
// documentName = documentName.substring(0, 255);
// AccountRequest req = accountRequestService.submitAccountRequest(
// userId, accountType, BigDecimal.ZERO, purpose, documentPath, documentName);
// return ResponseEntity.status(HttpStatus.CREATED)
// .body(Map.of("message", "Account request submitted successfully"));
// } catch (IllegalArgumentException e) {
// logger.error("Submit request failed: invalid argument. Body: {}", body, e);
// return ResponseEntity.badRequest().body(Map.of("message", "Invalid account
// type or user ID"));
// } catch (Exception e) {
// logger.error("Submit request failed: unexpected error. Body: {}", body, e);
// return ResponseEntity.status(HttpStatus.BAD_REQUEST)
// .body(Map.of("message", "Failed to submit request: " + e.getMessage()));
// }
// }

// @GetMapping("/requests")
// public ResponseEntity<List<AccountRequest>> getAllRequests() {
// return ResponseEntity.ok(accountRequestService.getAllAccountRequests());
// }

// @GetMapping("/requests/pending")
// public ResponseEntity<List<AccountRequest>> getPendingRequests() {
// return ResponseEntity.ok(accountRequestService.getPendingAccountRequests());
// }

// @GetMapping("/requests/user/{userId}")
// public ResponseEntity<List<AccountRequest>> getRequestsByUser(@PathVariable
// Long userId) {
// return ResponseEntity.ok(accountRequestService.getAccountRequests(userId));
// }

// @GetMapping("/requests/{id}")
// public ResponseEntity<AccountRequest> getRequestById(@PathVariable Long id) {
// try {
// return ResponseEntity.ok(accountRequestService.getAccountRequestById(id));
// } catch (Exception e) {
// return ResponseEntity.notFound().build();
// }
// }

// @PutMapping("/requests/{id}/approve")
// public ResponseEntity<AccountRequest> approveRequest(
// @PathVariable Long id,
// @RequestBody(required = false) Map<String, Object> body) {
// try {
// Long reviewerId = (body != null && body.containsKey("reviewerId"))
// ? Long.valueOf(body.get("reviewerId").toString())
// : null;
// String notes = (body != null) ? body.getOrDefault("reviewNotes",
// "").toString() : "";
// AccountRequest approved = accountRequestService.approveAccountRequest(id,
// reviewerId, notes);
// sendNotification(approved.getUserId(), "Account Request Approved",
// "Your " + approved.getAccountType()
// + " account request has been approved! Set up your PIN to get started.",
// "ACCOUNT");
// return ResponseEntity.ok(approved);
// } catch (Exception e) {
// return ResponseEntity.status(HttpStatus.BAD_REQUEST).build();
// }
// }

// @PutMapping("/requests/{id}/reject")
// public ResponseEntity<AccountRequest> rejectRequest(
// @PathVariable Long id,
// @RequestBody(required = false) Map<String, Object> body) {
// try {
// Long reviewerId = (body != null && body.containsKey("reviewerId"))
// ? Long.valueOf(body.get("reviewerId").toString())
// : null;
// String notes = (body != null) ? body.getOrDefault("reviewNotes",
// "").toString() : "";
// AccountRequest rejected = accountRequestService.rejectAccountRequest(id,
// reviewerId, notes);
// sendNotification(rejected.getUserId(), "Account Request Rejected",
// "Your " + rejected.getAccountType() + " account request was not approved. " +
// (notes != null && !notes.isEmpty() ? "Reason: " + notes : "Please contact
// support."),
// "ACCOUNT");
// return ResponseEntity.ok(rejected);
// } catch (Exception e) {
// return ResponseEntity.status(HttpStatus.BAD_REQUEST).build();
// }
// }

// @DeleteMapping("/requests/all")
// public ResponseEntity<?> deleteAllRequests(
// @RequestHeader(value = "role", required = false) String role) {
// if ("ACCOUNT_HOLDER".equals(role)) {
// return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
// }
// accountRequestService.deleteAllAccountRequests();
// return ResponseEntity.ok(Map.of("message", "All account requests deleted"));
// }
// }