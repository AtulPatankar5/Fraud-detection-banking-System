package com.banking.accountservice.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AccountDashboardResponse {

    private long totalAccounts;

    private long activeAccounts;

    private BigDecimal totalBalance;
}