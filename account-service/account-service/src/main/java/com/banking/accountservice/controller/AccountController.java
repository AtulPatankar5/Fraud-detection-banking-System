package com.banking.accountservice.controller;

import com.banking.accountservice.dto.*;
import com.banking.accountservice.response.ApiResponse;
import com.banking.accountservice.service.AccountService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Positive;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.web.server.ResponseStatusException;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;

import java.math.BigDecimal;

@RestController
@RequestMapping("/api/v1/accounts")
@Slf4j
@RequiredArgsConstructor
@Validated
public class AccountController {

    private final AccountService accountService;

    @Value("${security.internal-service.token}")
    private String internalServiceToken;

    @PostMapping("/create")
    public ResponseEntity<ApiResponse<AccountResponse>> createAccount(
            @Valid @RequestBody CreateAccountRequest request,
            @AuthenticationPrincipal Jwt jwt) {

        Long userId = jwt.getClaim("userId");

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success(
                        "Account Created Successfully",
                        accountService.createAccount(request, userId)
                ));
    }

    @GetMapping("/{accountNumber}")
    public ResponseEntity<ApiResponse<AccountResponse>> getAccountByAccountNumber(
            @PathVariable String accountNumber,
            @AuthenticationPrincipal Jwt jwt) {

        Long userId = jwt.getClaim("userId");

        return ResponseEntity.ok(
                ApiResponse.success(
                        "Account fetched Successfully!",
                        accountService.getAccountByAccountNumber(
                                accountNumber, userId
                        )
                )
        );
    }


    @GetMapping("/internal/{accountNumber}/balance")
    public ResponseEntity<ApiResponse<BigDecimal>> getInternalBalance(
            @PathVariable String accountNumber,
            @RequestHeader(value = "X-Internal-Service-Token", required = false)
            String serviceToken) {

        // Validate internal service token
        if (serviceToken == null ||
                !MessageDigest.isEqual(
                        internalServiceToken.getBytes(StandardCharsets.UTF_8),
                        serviceToken.getBytes(StandardCharsets.UTF_8))) {

            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Invalid internal service credentials"
            );
        }

        return ResponseEntity.ok(
                ApiResponse.success(
                        "Internal balance fetched successfully",
                        accountService.getAccountBalanceForInternalService(accountNumber)
                )
        );
    }

    @GetMapping("/{accountNumber}/balance")
    public ResponseEntity<ApiResponse<BigDecimal>> getBalance(
            @PathVariable String accountNumber,
            @AuthenticationPrincipal Jwt jwt) {

        Long userId = jwt.getClaim("userId");

        return ResponseEntity.ok(
                ApiResponse.success(
                        "Balance fetched successfully",
                        accountService.getBalance(accountNumber, userId)
                )
        );
    }


    @PutMapping("/{accountNumber}/block")
    public ResponseEntity<ApiResponse<Void>> blockAccount(@PathVariable String accountNumber) {
        accountService.blockAccount(accountNumber);
        return ResponseEntity.ok(
                ApiResponse.success(
                        "Account blocked",
                        null
                ));
    }


    //Saga Step 1 - Deduct balance
    // Called from transaction service when transfer is initiated
    @PutMapping("/{accountNumber}/deduct")
    public ResponseEntity<ApiResponse<Void>> deductBalance(
            @RequestParam @Positive BigDecimal amount,
            @PathVariable String accountNumber,
            @AuthenticationPrincipal Jwt jwt) {

        Long userId = jwt.getClaim("userId");

        accountService.debitBalance(
                accountNumber,
                amount,
                userId
        );

        return ResponseEntity.ok(
                ApiResponse.success(
                        "Amount deducted Successfully",
                        null
                )
        );
    }

    /**
     * Saga Step 4- compensating transaction endpoint
     * Called by transaction service in 2 scenario's
     * 1. Fraud Detected - Refund Sender --> Undo Step 1
     * 2. Transaction Completed- amount Credited to Receiver
     */
    @PutMapping("/{accountNumber}/credit")
    public ResponseEntity<ApiResponse<Void>> creditBalance(@PathVariable String accountNumber,
                                                           @RequestParam @Positive BigDecimal amount) {

        accountService.creditBalance(accountNumber, amount);
        return ResponseEntity.ok(
                ApiResponse.success(
                        "Amount credited Successfully",
                        null
                )
        );
    }

    @GetMapping("/dashboard/summary")
    public ResponseEntity<ApiResponse<AccountDashboardResponse>>
    getDashboardSummary(@AuthenticationPrincipal Jwt jwt) {

        Long userId = jwt.getClaim("userId");
        String role = jwt.getClaimAsString("role");

        return ResponseEntity.ok(
                ApiResponse.success(
                        "Dashboard summary fetched successfully",
                        accountService.getDashboardSummary(userId, role)
                )
        );
    }

    @GetMapping("/{accountNumber}/dashboard")
    public ResponseEntity<ApiResponse<AccountTransactionDashboardResponse>>
    getAccountTransactionDashboard(
            @PathVariable String accountNumber,
            @AuthenticationPrincipal Jwt jwt) {

        Long userId = jwt.getClaim("userId");

        return ResponseEntity.ok(
                ApiResponse.success(
                        "Account dashboard fetched successfully",
                        accountService.getAccountTransactionDashboard(
                                accountNumber, userId
                        )
                )
        );
    }


    @GetMapping("/{accountNumber}/notification-dashboard")
    public ResponseEntity<ApiResponse<AccountNotificationDashboardResponse>>
    getAccountNotificationDashboard(
            @PathVariable String accountNumber,
            @AuthenticationPrincipal Jwt jwt) {

        Long userId = jwt.getClaim("userId");

        return ResponseEntity.ok(
                ApiResponse.success(
                        "Account notification dashboard fetched successfully",
                        accountService.getAccountNotificationDashboard(
                                accountNumber, userId
                        )
                )
        );
    }

}
