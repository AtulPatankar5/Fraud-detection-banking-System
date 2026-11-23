
package com.banking.transactionservice.service;

import com.banking.transactionservice.entity.Transaction;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Service;

import java.security.SecureRandom;
import java.util.HashMap;
import java.util.Map;
import java.util.concurrent.TimeUnit;

@Service
@RequiredArgsConstructor
@Slf4j
public class OtpService {

    private final RedisTemplate<String, String> redisTemplate;

    private final KafkaTemplate<String, Object> kafkaTemplate;

    private static final SecureRandom RANDOM = new SecureRandom();

    private static final String OTP_KEY_PREFIX = "verification:otp";

    private static final String OTP_ATTEMPTS_KEY_PREFIX = "verification:attempts:";

    private static final String TRANSACTION_OTP_GENERATE_TOPIC = "transaction.otp.generated";

    private static final int OTP_EXPIRY_MINUTES = 5;

    /**
     * Generates OTP, stores it in Redis and publishes
     * an OTP notification event to Kafka.
     *
     * @param transaction transaction requiring verification
     * @param reason      reason for OTP verification
     * @param resendCount number of times OTP has been resent
     */
    public void generateAndPublishOtp(
            Transaction transaction,
            String reason,
            long resendCount) {

        String transactionId = transaction.getId();

        // Generate secure 6-digit OTP
        String otp = String.format("%06d", RANDOM.nextInt(1_000_000));

        // Store OTP in Redis for 5 minutes
        String otpKey = OTP_KEY_PREFIX + transactionId;

        redisTemplate.opsForValue().set(
                otpKey,
                otp,
                OTP_EXPIRY_MINUTES,
                TimeUnit.MINUTES);

        // Initialize failed-attempt counter if it doesn't exist.
        // If it already exists, refresh its expiry without resetting the count.
        String attemptsKey = OTP_ATTEMPTS_KEY_PREFIX + transactionId;

        Boolean initialized = redisTemplate.opsForValue().setIfAbsent(
                attemptsKey,
                "0",
                OTP_EXPIRY_MINUTES,
                TimeUnit.MINUTES);

        if (Boolean.FALSE.equals(initialized)) {
            redisTemplate.expire(
                    attemptsKey,
                    OTP_EXPIRY_MINUTES,
                    TimeUnit.MINUTES);
        }

        // Prepare OTP notification event
        Map<String, Object> otpEvent = new HashMap<>();

        otpEvent.put("transactionId", transactionId);
        otpEvent.put("accountNumber", transaction.getSenderAccountNumber());
        otpEvent.put("email", transaction.getEmail());
        otpEvent.put("reason", reason);
        otpEvent.put("otp", otp);
        otpEvent.put("amount", transaction.getAmount());

        // Unique event ID for notification idempotency
        String eventId = resendCount == 0
                ? "transaction.otp.generated:" + transactionId
                : "transaction.otp.generated:" + transactionId + ":" + resendCount;

        otpEvent.put("eventId", eventId);

        // Publish event to Notification Service
        kafkaTemplate.send(
                TRANSACTION_OTP_GENERATE_TOPIC,
                transactionId,
                otpEvent);

        log.info(
                "OTP generated and notification event published for transaction {}. Resend count: {}",
                transactionId,
                resendCount);
    }
}
