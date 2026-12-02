package com.banking.transactionservice.service;

import com.banking.transactionservice.client.AccountServiceClient;
import com.banking.transactionservice.dto.AccountResponse;
import com.banking.transactionservice.dto.TransactionResponse;
import com.banking.transactionservice.dto.TransferRequest;
import com.banking.transactionservice.entity.Transaction;
import com.banking.transactionservice.entity.TransactionStatus;
import com.banking.transactionservice.entity.TransactionType;
import com.banking.transactionservice.event.TransactionCompletedEvent;
import com.banking.transactionservice.event.TransactionInitiatedEvent;
import com.banking.transactionservice.exception.customExceptions.InvalidTransactionException;
import com.banking.transactionservice.exception.customExceptions.TransactionNotFoundException;
import com.banking.transactionservice.repository.TransactionRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.TimeUnit;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class TransactionService {

    private final TransactionRepository transactionRepository;
    private final AccountServiceClient accountServiceClient;
    private final KafkaTemplate<String, Object> kafkaTemplate;
    private final RedisTemplate<String, String> redisTemplate;
    private final OutboxService outboxService;

    private static final String TRANSACTION_INITIATED_TOPIC = "transaction.initiated";
    private static final String TRANSACTION_COMPLETED_TOPIC = "transaction.completed";
    private static final String TRANSACTION_REFUNDED_TOPIC = "transaction.refunded";

    private static final String FRAUD_DETECTED_TOPIC = "fraud.detected";

    private static final String OTP_KEY_PREFIX = "verification:otp";
    private static final String OTP_ATTEMPTS_KEY_PREFIX = "verification:attempts:";

    private static final int MAX_OTP_ATTEMPTS = 5;

    private static final String OTP_RESEND_COUNT_PREFIX = "verification:resend-count:";

    private static final String OTP_RESEND_COOLDOWN_PREFIX = "verification:resend-cooldown:";

    private static final int MAX_OTP_RESENDS = 3;
    private static final long RESEND_COOLDOWN_SECONDS = 60;
    private final OtpService otpService;

    /**
     * SAGA Step 1: Initiate Transfer
     * Deduct from sender via feign client
     * saves transaction as processing
     * publish event to kafka for fraud check
     * returns
     *
     * @param transferRequest
     * @return
     */
    @Transactional
    public TransactionResponse transfer(TransferRequest transferRequest) {

        log.info("SAGA Starts - Transfer from {} -> {} and amount {}",
                transferRequest.getSenderAccountNumber(),
                transferRequest.getReceiverAccountNumber(),
                transferRequest.getAmount());

        // Step 1: Fetch sender account details
        AccountResponse senderAccount = accountServiceClient
                .getAccountDetails(transferRequest.getSenderAccountNumber())
                .data();

        if (senderAccount == null || senderAccount.getEmail() == null
                || senderAccount.getEmail().isBlank()) {
            throw new IllegalStateException(
                    "Sender account email is not available");
        }

        // Step 2: Deduct balance from sender
        accountServiceClient.deductBalance(
                transferRequest.getAmount(),
                transferRequest.getSenderAccountNumber());

        // Step 3: Create transaction
        Transaction transaction = new Transaction();

        transaction.setSenderAccountNumber(
                transferRequest.getSenderAccountNumber());

        transaction.setReceiverAccountNumber(
                transferRequest.getReceiverAccountNumber());

        transaction.setEmail(senderAccount.getEmail());

        transaction.setAmount(transferRequest.getAmount());

        transaction.setType(TransactionType.TRANSFER);

        transaction.setStatus(TransactionStatus.PROCESSING);

        transaction.setDescription(transferRequest.getDescription());

        transaction.setReferenceNumber(UUID.randomUUID().toString());

        // Step 4: Save transaction
        Transaction savedTransaction = transactionRepository.save(transaction);

        log.info("Transaction saved as Processing, {}",
                savedTransaction.getId());

        // Step 5: Publish transaction initiated event
        TransactionInitiatedEvent initiatedEvent = new TransactionInitiatedEvent(
                savedTransaction.getId(),
                savedTransaction.getSenderAccountNumber(),
                savedTransaction.getReceiverAccountNumber(),
                savedTransaction.getAmount(),
                savedTransaction.getDescription());


        outboxService.saveEvent(
                savedTransaction.getId(),
                TRANSACTION_INITIATED_TOPIC,
                savedTransaction.getId(),
                initiatedEvent
        );

        log.info(
                "SAGA Step 2: Transaction initiated event saved in Outbox"
        );
        log.info("SAGA Step 2: TransactionEvent Published");

        return mapToResponse(savedTransaction);
    }

    private TransactionResponse mapToResponse(Transaction transaction) {
        TransactionResponse transactionResponse = new TransactionResponse();
        transactionResponse.setId(transaction.getId());
        transactionResponse.setDescription(transaction.getDescription());
        transactionResponse.setAmount(transaction.getAmount());
        transactionResponse.setSenderAccountNumber(transaction.getSenderAccountNumber());
        transactionResponse.setReceiverAccountNumber(transaction.getReceiverAccountNumber());
        transactionResponse.setStatus(transaction.getStatus());
        transactionResponse.setType(transaction.getType());
        transactionResponse.setReferenceNumber(transaction.getReferenceNumber());
        transactionResponse.setCompletedAt(transaction.getCompletedAt());
        transactionResponse.setCreatedAt(transaction.getCreatedAt());
        transactionResponse.setFailureReason(transaction.getFailureReason());

        return transactionResponse;

    }

    public TransactionResponse getTransaction(String transactionId) {
        return mapToResponse(getTransactionOrThrow(transactionId));
    }

    public List<TransactionResponse> getTransactionHistory(String accountNumber) {
        return transactionRepository.findBySenderAccountNumberOrderByCreatedAtDesc(accountNumber)
                .stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    @Transactional
    public TransactionResponse verifyOtp(String transactionId, String otp) {

        log.info("OTP verification requested for transaction {}", transactionId);

        Transaction transaction = getTransactionOrThrow(transactionId);

        // 1. Validate transaction status
        if (transaction.getStatus() != TransactionStatus.PENDING_VERIFICATION) {
            throw new InvalidTransactionException(
                    "Transaction is not pending OTP verification");
        }

        String otpKey = OTP_KEY_PREFIX + transactionId;
        String attemptsKey = OTP_ATTEMPTS_KEY_PREFIX + transactionId;

        // 2. Fetch OTP from Redis
        String storedOtp = redisTemplate.opsForValue().get(otpKey);

        // 3. Handle expired OTP
        if (storedOtp == null) {

            log.warn("OTP expired for transaction {}", transactionId);

            redisTemplate.delete(attemptsKey);

            compensateTransaction(
                    transaction,
                    "OTP expired - Transaction cancelled and amount refunded");

            return mapToResponse(transaction);
        }

        // 4. Validate OTP
        boolean validOtp = MessageDigest.isEqual(
                storedOtp.getBytes(StandardCharsets.UTF_8),
                otp.getBytes(StandardCharsets.UTF_8));

        // 5. Handle incorrect OTP
        if (!validOtp) {

            Long attempts = redisTemplate.opsForValue().increment(attemptsKey);
            redisTemplate.expire(
                    attemptsKey,
                    5,
                    TimeUnit.MINUTES);
            if (attempts == null) {
                throw new InvalidTransactionException("Unable to update OTP attempts");
            }

            log.warn(
                    "Invalid OTP for transaction {}. Attempt {}/{}",
                    transactionId,
                    attempts,
                    MAX_OTP_ATTEMPTS);

            if (attempts >= MAX_OTP_ATTEMPTS) {

                log.warn(
                        "Maximum OTP attempts exceeded for transaction {}",
                        transactionId);

                redisTemplate.delete(otpKey);
                redisTemplate.delete(attemptsKey);

                blockAccountAndCompensate(
                        transaction,
                        "Maximum OTP attempts exceeded. Account blocked and transaction refunded");
            }

            return mapToResponse(transaction);
        }

        // 6. OTP correct
        log.info("OTP verified successfully for transaction {}", transactionId);

        redisTemplate.delete(otpKey);
        redisTemplate.delete(attemptsKey);

        // 7. Complete transaction
        completeTransaction(transaction);

        return mapToResponse(transaction);
    }

    private void completeTransaction(Transaction transaction) {

        transaction.setStatus(TransactionStatus.COMPLETED);
        transaction.setCompletedAt(LocalDateTime.now());

        Transaction savedTransaction = transactionRepository.save(transaction);

        TransactionCompletedEvent completedEvent = new TransactionCompletedEvent();
        completedEvent.setTransactionId(savedTransaction.getId());
        completedEvent.setAmount(savedTransaction.getAmount());
        completedEvent.setDescription(savedTransaction.getDescription());
        completedEvent.setReceiverAccountNumber(savedTransaction.getReceiverAccountNumber());
        completedEvent.setSenderAccountNumber(savedTransaction.getSenderAccountNumber());
        completedEvent.setEmail(savedTransaction.getEmail());

        // Stable event ID for notification idempotency
        completedEvent.setEventId(
                "transaction.completed:" + savedTransaction.getId()
        );

        // Save event in Outbox instead of publishing directly to Kafka
        outboxService.saveEvent(
                savedTransaction.getId(),
                TRANSACTION_COMPLETED_TOPIC,
                savedTransaction.getId(),
                completedEvent
        );

        log.info(
                "Transaction completed and event saved in Outbox. Transaction ID: {}",
                savedTransaction.getId()
        );
    }


    private void blockAccountAndCompensate(Transaction transaction, String reason) {

        // Step 1: Prepare fraud detected event
        Map<String, Object> fraudEvent = new HashMap<>();

        fraudEvent.put("transactionId", transaction.getId());
        fraudEvent.put("senderAccountNumber", transaction.getSenderAccountNumber());
        fraudEvent.put("reason", reason);
        fraudEvent.put(
                "eventId",
                "fraud.detected:" + transaction.getId()
        );

        // Step 2: Save fraud event in Outbox
        outboxService.saveEvent(
                transaction.getId(),
                FRAUD_DETECTED_TOPIC,
                transaction.getSenderAccountNumber(),
                fraudEvent
        );

        log.warn(
                "fraud.detected event saved in Outbox. Blocking account: {}",
                transaction.getSenderAccountNumber()
        );

        // Step 3: Saga compensation and refund
        compensateTransaction(transaction, reason);
    }

    private void compensateTransaction(Transaction transaction, String reason) {

        log.warn(
                "SAGA COMPENSATE. Refunding: {} and amount {}",
                transaction.getSenderAccountNumber(),
                transaction.getAmount()
        );

        // Step 1: Refund sender through Account Service
        accountServiceClient.creditBalance(
                transaction.getSenderAccountNumber(),
                transaction.getAmount()
        );

        // Step 2: Fetch sender email
        AccountResponse senderAccount = accountServiceClient.getAccountDetails(
                transaction.getSenderAccountNumber()
        ).data();

        String senderEmail = senderAccount.getEmail();

        // Step 3: Update transaction status
        transaction.setStatus(TransactionStatus.FLAGGED);
        transaction.setFailureReason(
                reason + "- SAGA Compensation executed, amount refunded at " + LocalDateTime.now()
        );

        Transaction savedTransaction = transactionRepository.save(transaction);

        // Step 4: Prepare refund event
        Map<String, Object> refundEvent = new HashMap<>();

        refundEvent.put("transactionId", savedTransaction.getId());
        refundEvent.put("senderAccountNumber", savedTransaction.getSenderAccountNumber());
        refundEvent.put("refundAmount", savedTransaction.getAmount());
        refundEvent.put("reason", reason);
        refundEvent.put(
                "eventId",
                "transaction.refunded:" + savedTransaction.getId()
        );
        refundEvent.put("email", senderEmail);

        // Step 5: Save refund event in Outbox
        outboxService.saveEvent(
                savedTransaction.getId(),
                TRANSACTION_REFUNDED_TOPIC,
                savedTransaction.getId(),
                refundEvent
        );

        log.info(
                "SAGA Compensation completed. Refund: {}, Account: {}. Refund event saved in Outbox.",
                savedTransaction.getAmount(),
                savedTransaction.getSenderAccountNumber()
        );
    }


    @Transactional
    public void processCleanResult(String transactionId) {
        Transaction transaction = getTransactionOrThrow(transactionId);

        // Idempotency- ensure that transaction is not sent to receiver or sender twice.
        if (transaction.getStatus() != TransactionStatus.PROCESSING) {
            log.warn("Transaction  {} not processing. Skipping ", transactionId);
            return;
        }

        completeTransaction(transaction);

    }

    public TransactionResponse resendOtp(String transactionId) {

        log.info("OTP resend requested for transaction {}", transactionId);

        Transaction transaction = getTransactionOrThrow(transactionId);

        if (transaction.getStatus() != TransactionStatus.PENDING_VERIFICATION) {
            throw new InvalidTransactionException(
                    "OTP can only be resent for pending verification transactions");
        }

        String countKey = OTP_RESEND_COUNT_PREFIX + transactionId;
        String cooldownKey = OTP_RESEND_COOLDOWN_PREFIX + transactionId;

        // Acquire the 60-second cooldown.
        Boolean acquired = redisTemplate.opsForValue().setIfAbsent(
                cooldownKey,
                "1",
                RESEND_COOLDOWN_SECONDS,
                TimeUnit.SECONDS);

        if (!Boolean.TRUE.equals(acquired)) {
            throw new InvalidTransactionException(
                    "Please wait 60 seconds before requesting another OTP");
        }

        Long resendCount = redisTemplate.opsForValue().increment(countKey);

        if (resendCount == null) {
            redisTemplate.delete(cooldownKey);
            throw new IllegalStateException("Unable to process OTP resend request");
        }

        // Keep resend count for 30 minutes.
        if (resendCount == 1) {
            redisTemplate.expire(countKey, 30, TimeUnit.MINUTES);
        }

        if (resendCount > MAX_OTP_RESENDS) {
            throw new InvalidTransactionException(
                    "Maximum OTP resend limit exceeded");
        }
        // Generate a new OTP and publish notification.
        otpService.generateAndPublishOtp(
                transaction,
                "OTP resend requested",
                resendCount);

        log.info("OTP resend {}/{} completed for transaction {}",
                resendCount, MAX_OTP_RESENDS, transactionId);

        return mapToResponse(transaction);
    }


    @Transactional
    public void processVerificationRequired(
            String transactionId,
            String email,
            String reason) {

        int updated = transactionRepository.updateToPendingVerificationIfProcessing(
                transactionId,
                email,
                TransactionStatus.PROCESSING,
                TransactionStatus.PENDING_VERIFICATION
        );

        // Another consumer may already have claimed this transaction.
        if (updated == 0) {
            log.warn(
                    "Transaction {} is not in PROCESSING state. Duplicate verification event skipped.",
                    transactionId
            );
            return;
        }

        // Reload the transaction after the bulk database update.
        Transaction transaction = getTransactionOrThrow(transactionId);

        // Generate OTP and wait for Kafka acknowledgement.
        otpService.generateAndPublishOtp(transaction, reason, 0);

        log.info(
                "Verification initiated successfully for transaction {}",
                transactionId
        );
    }


    private Transaction getTransactionOrThrow(String transactionId) {

        return transactionRepository.findById(transactionId)
                .orElseThrow(() -> new TransactionNotFoundException(
                        "Transaction not found with id: " + transactionId));
    }
}
