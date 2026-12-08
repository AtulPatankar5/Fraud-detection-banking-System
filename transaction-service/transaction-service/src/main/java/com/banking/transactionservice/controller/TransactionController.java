package com.banking.transactionservice.controller;

import com.banking.transactionservice.dto.TransactionResponse;
import com.banking.transactionservice.dto.TransferRequest;
import com.banking.transactionservice.entity.TransactionStatus;
import com.banking.transactionservice.exception.ErrorCode;
import com.banking.transactionservice.response.ApiResponse;
import com.banking.transactionservice.service.TransactionService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/transactions")
@Slf4j
@RequiredArgsConstructor
@Validated
public class TransactionController {

    private final TransactionService transactionService;


    @PostMapping("/transfer")
    public ResponseEntity<ApiResponse<TransactionResponse>> transfer(
            @Valid @RequestBody TransferRequest transferRequest,
            @AuthenticationPrincipal Jwt jwt,
            @RequestHeader("Authorization") String authorization) {

        Long userId = jwt.getClaim("userId");

        log.info("Transfer request initiated by userId: {}", userId);

        return ResponseEntity.status(HttpStatus.CREATED).body(
                ApiResponse.success(
                        "Transaction initiated successfully",
                        transactionService.transfer(transferRequest, authorization)
                )
        );
    }

    @GetMapping("/{transactionId}")
    public ResponseEntity<ApiResponse<TransactionResponse>> getTransaction(
            @PathVariable @NotBlank String transactionId) {
        return ResponseEntity.ok(ApiResponse.success("Transaction retrieved successfully",
                transactionService.getTransaction(transactionId)));
    }

       @GetMapping("/account/{accountNumber}/history")
    public ResponseEntity<ApiResponse<List<TransactionResponse>>> getTransactionHistory(
            @PathVariable String accountNumber) {

        return ResponseEntity.ok(
                ApiResponse.success(
                        "Transaction history fetched successfully",
                        transactionService.getTransactionHistory(accountNumber)
                )
        );
    }

    @PostMapping("/{transactionId}/verify")
    public ResponseEntity<ApiResponse<TransactionResponse>> verifyOTP(
            @PathVariable @NotBlank String transactionId,
            @RequestParam
            @NotBlank
            @Pattern(regexp = "\\d{6}", message = "OTP must be exactly 6 digits")
            String otp) {

        log.info("Verify OTP request for transaction {}", transactionId);

        TransactionResponse response = transactionService.verifyOtp(transactionId, otp);

        if (response.getStatus() == TransactionStatus.FLAGGED) {
            return ResponseEntity.ok(
                    ApiResponse.success(
                            "Transaction flagged. Amount refunded due to failed OTP verification.",
                            response
                    )
            );
        }

        if (response.getStatus() == TransactionStatus.COMPLETED) {
            return ResponseEntity.ok(
                    ApiResponse.success(
                            "OTP verified successfully. Transaction completed.",
                            response
                    )
            );
        }

        return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(
                ApiResponse.failure(
                        "Invalid OTP. Please try again.",
                        ErrorCode.INVALID_OTP,
                        "The OTP entered is incorrect."
                )
        );
    }


    @PostMapping("/{transactionId}/resend-otp")
    public ResponseEntity<ApiResponse<TransactionResponse>> resendOtp(
            @PathVariable @NotBlank String transactionId) {

        log.info("OTP resend request for transaction {}", transactionId);

        return ResponseEntity.ok(
                ApiResponse.success(
                        "OTP resent successfully",
                        transactionService.resendOtp(transactionId)
                )
        );
    }

}
