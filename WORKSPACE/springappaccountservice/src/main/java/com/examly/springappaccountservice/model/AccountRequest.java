package com.examly.springappaccountservice.model;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import com.examly.springappaccountservice.model.enums.RequestStatus;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

@Entity
@Table(name = "account_request")
public class AccountRequest {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "request_id")
    private Long requestId;

    @Column(name = "user_id")
    @NotNull
    private Long userId;

    @Column(name = "account_type", length = 255)
    @NotBlank
    private String accountType;

    @Column(name = "initial_deposit")
    private BigDecimal initialDeposit = BigDecimal.ZERO;

    @Column(name = "account_purpose", length = 500)
    private String accountPurpose;

    @Column(name = "document_path", columnDefinition = "LONGTEXT")
    private String documentPath;

    @Column(name = "document_name", length = 255)
    private String documentName;

    @Column(name = "status")
    @Enumerated(EnumType.STRING)
    private RequestStatus status = RequestStatus.PENDING;

    @Column(name = "reviewed_by")
    private Long reviewedBy;

    @Column(name = "review_notes", length = 1000)
    @Size(max = 1000)
    private String reviewNotes;

    @Column(name = "reviewed_at")
    private LocalDateTime reviewedAt;

    @Column(name = "created_at")
    private LocalDateTime createdAt = LocalDateTime.now();

    @Column(name = "updated_at")
    private LocalDateTime updatedAt = LocalDateTime.now();

    @Column(name = "approved_account_id")
    private Long approvedAccountId;

    public AccountRequest() {
    }

    public AccountRequest(Long requestId, @NotNull Long userId, @NotBlank String accountType, BigDecimal initialDeposit,
            @Size(max = 500) String accountPurpose, String documentPath, String documentName, RequestStatus status,
            Long reviewedBy, @Size(max = 1000) String reviewNotes, LocalDateTime reviewedAt, LocalDateTime createdAt,
            LocalDateTime updatedAt, Long approvedAccountId) {
        this.requestId = requestId;
        this.userId = userId;
        this.accountType = accountType;
        this.initialDeposit = initialDeposit;
        this.accountPurpose = accountPurpose;
        this.documentPath = documentPath;
        this.documentName = documentName;
        this.status = status;
        this.reviewedBy = reviewedBy;
        this.reviewNotes = reviewNotes;
        this.reviewedAt = reviewedAt;
        this.createdAt = createdAt;
        this.updatedAt = updatedAt;
        this.approvedAccountId = approvedAccountId;
    }

    public Long getRequestId() {
        return requestId;
    }

    public void setRequestId(Long requestId) {
        this.requestId = requestId;
    }

    public Long getUserId() {
        return userId;
    }

    public void setUserId(Long userId) {
        this.userId = userId;
    }

    public String getAccountType() {
        return accountType;
    }

    public void setAccountType(String accountType) {
        this.accountType = accountType;
    }

    public BigDecimal getInitialDeposit() {
        return initialDeposit;
    }

    public void setInitialDeposit(BigDecimal initialDeposit) {
        this.initialDeposit = initialDeposit;
    }

    public String getAccountPurpose() {
        return accountPurpose;
    }

    public void setAccountPurpose(String accountPurpose) {
        this.accountPurpose = accountPurpose;
    }

    public String getDocumentPath() {
        return documentPath;
    }

    public void setDocumentPath(String documentPath) {
        this.documentPath = documentPath;
    }

    public String getDocumentName() {
        return documentName;
    }

    public void setDocumentName(String documentName) {
        this.documentName = documentName;
    }

    public RequestStatus getStatus() {
        return status;
    }

    public void setStatus(RequestStatus status) {
        this.status = status;
    }

    public Long getReviewedBy() {
        return reviewedBy;
    }

    public void setReviewedBy(Long reviewedBy) {
        this.reviewedBy = reviewedBy;
    }

    public String getReviewNotes() {
        return reviewNotes;
    }

    public void setReviewNotes(String reviewNotes) {
        this.reviewNotes = reviewNotes;
    }

    public LocalDateTime getReviewedAt() {
        return reviewedAt;
    }

    public void setReviewedAt(LocalDateTime reviewedAt) {
        this.reviewedAt = reviewedAt;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }

    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }

    public void setUpdatedAt(LocalDateTime updatedAt) {
        this.updatedAt = updatedAt;
    }

    public Long getApprovedAccountId() {
        return approvedAccountId;
    }

    public void setApprovedAccountId(Long approvedAccountId) {
        this.approvedAccountId = approvedAccountId;
    }

}