
package com.banking.accountservice.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class TransactionHistoryResponse {

    private String id;
    private String description;
    private BigDecimal amount;
    private String senderAccountNumber;
    private String receiverAccountNumber;
    private String status;
    private String type;
    private String referenceNumber;
    private LocalDateTime completedAt;
    private LocalDateTime createdAt;
    private String failureReason;
}
