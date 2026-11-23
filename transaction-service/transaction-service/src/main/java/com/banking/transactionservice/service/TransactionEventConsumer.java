
package com.banking.transactionservice.service;

import com.banking.transactionservice.client.AccountServiceClient;
import com.banking.transactionservice.dto.AccountResponse;
import com.banking.transactionservice.entity.Transaction;
import com.banking.transactionservice.entity.TransactionStatus;
import com.banking.transactionservice.exception.customExceptions.TransactionNotFoundException;
import com.banking.transactionservice.repository.TransactionRepository;
import com.banking.transactionservice.response.ApiResponse;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.stereotype.Service;

import java.util.Map;

@Slf4j
@Service
@RequiredArgsConstructor
public class TransactionEventConsumer {

    private final TransactionRepository transactionRepository;

    private final TransactionService transactionService;

    private final AccountServiceClient accountServiceClient;

    private final OtpService otpService;

    /**
     * Consumes verification.required event.
     * Generates OTP and requests customer verification.
     */
    @KafkaListener(topics = "verification.required")
    public void consumerVerificationRequired(
            @Payload Map<String, Object> payload) {

        try {
            String transactionId = (String) payload.get("transactionId");
            String accountNumber = (String) payload.get("senderAccountNumber");
            String reason = (String) payload.get("reason");

            log.info(
                    "Verification required - Transaction {} and reason {}",
                    transactionId,
                    reason
            );

            Transaction transaction = transactionRepository.findById(transactionId)
                    .orElseThrow(() -> new TransactionNotFoundException(
                            "Transaction not found: " + transactionId
                    ));

            // Process only transactions currently in PROCESSING state
            if (transaction.getStatus() != TransactionStatus.PROCESSING) {

                log.warn(
                        "Transaction {} not processing. Skipping.",
                        transactionId
                );

                return;
            }

            // Fetch customer email from Account Service
            ApiResponse<AccountResponse> accountResponse =
                    accountServiceClient.getAccountDetails(accountNumber);

            if (accountResponse == null
                    || !accountResponse.success()
                    || accountResponse.data() == null
                    || accountResponse.data().getEmail() == null
                    || accountResponse.data().getEmail().isBlank()) {

                throw new IllegalStateException(
                        "Customer email not found for account: " + accountNumber
                );
            }

            // Update transaction status
            transaction.setEmail(accountResponse.data().getEmail());
            transaction.setStatus(TransactionStatus.PENDING_VERIFICATION);
            transactionRepository.save(transaction);

            // Generate OTP, store in Redis and publish Kafka notification
            otpService.generateAndPublishOtp(transaction, reason, 0);

            log.info(
                    "OTP generated and notification event published for transaction {}",
                    transactionId
            );

        } catch (Exception e) {

            log.error(
                    "Error handling verification required for transaction",
                    e
            );

            throw e;
        }
    }

    /**
     * Consumes fraud.check.clean event.
     * Completes transactions that pass fraud verification.
     */
    @KafkaListener(topics = "fraud.check.clean")
    public void consumeFraudCheckCleanResult(
            @Payload Map<String, Object> payload) {

        try {

            String transactionId = (String) payload.get("transactionId");

            transactionService.processCleanResult(transactionId);

        } catch (Exception e) {

            log.error(
                    "Error handling fraud check clean result",
                    e
            );

            throw e;
        }
    }
}
