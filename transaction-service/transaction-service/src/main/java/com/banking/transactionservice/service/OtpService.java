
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
import java.util.concurrent.ExecutionException;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.TimeoutException;

@Service
@RequiredArgsConstructor
@Slf4j
public class OtpService {

    private final RedisTemplate<String, String> redisTemplate;
    private final KafkaTemplate<String, Object> kafkaTemplate;

    private static final SecureRandom RANDOM = new SecureRandom();

    private static final String OTP_KEY_PREFIX = "verification:otp";
    private static final String OTP_OPERATION_KEY_PREFIX = "verification:otp:operation:";
    private static final String OTP_ATTEMPTS_KEY_PREFIX = "verification:attempts:";

    private static final String TRANSACTION_OTP_GENERATE_TOPIC =
            "transaction.otp.generated";

    private static final int OTP_EXPIRY_MINUTES = 5;
    private static final int KAFKA_ACK_TIMEOUT_SECONDS = 10;

    public void generateAndPublishOtp(
            Transaction transaction,
            String reason,
            long resendCount) {

        String transactionId = transaction.getId();

        // Each initial generation/resend has its own stable operation key.
        String operationKey = OTP_OPERATION_KEY_PREFIX
                + transactionId + ":" + resendCount;

        String otpKey = OTP_KEY_PREFIX + transactionId;

        // Reuse OTP if this operation is being retried.
        String otp = redisTemplate.opsForValue().get(operationKey);

        if (otp == null) {

            String generatedOtp =
                    String.format("%06d", RANDOM.nextInt(1_000_000));

            Boolean stored = redisTemplate.opsForValue().setIfAbsent(
                    operationKey,
                    generatedOtp,
                    OTP_EXPIRY_MINUTES,
                    TimeUnit.MINUTES
            );

            if (Boolean.TRUE.equals(stored)) {
                otp = generatedOtp;
            } else if (Boolean.FALSE.equals(stored)) {

                // Another request may have generated the OTP concurrently.
                otp = redisTemplate.opsForValue().get(operationKey);

                if (otp == null) {
                    throw new IllegalStateException(
                            "Unable to retrieve OTP for transaction: " + transactionId
                    );
                }

            } else {
                throw new IllegalStateException(
                        "Unable to store OTP for transaction: " + transactionId
                );
            }
        }

        // Store the active OTP used by the verification endpoint.
        redisTemplate.opsForValue().set(
                otpKey,
                otp,
                OTP_EXPIRY_MINUTES,
                TimeUnit.MINUTES
        );

        // Initialize failed-attempt counter if it doesn't exist.
        String attemptsKey = OTP_ATTEMPTS_KEY_PREFIX + transactionId;

        Boolean initialized = redisTemplate.opsForValue().setIfAbsent(
                attemptsKey,
                "0",
                OTP_EXPIRY_MINUTES,
                TimeUnit.MINUTES
        );

        if (Boolean.FALSE.equals(initialized)) {
            redisTemplate.expire(
                    attemptsKey,
                    OTP_EXPIRY_MINUTES,
                    TimeUnit.MINUTES
            );
        }

        // Prepare notification event.
        Map<String, Object> otpEvent = new HashMap<>();

        otpEvent.put("transactionId", transactionId);
        otpEvent.put("accountNumber", transaction.getSenderAccountNumber());
        otpEvent.put("email", transaction.getEmail());
        otpEvent.put("reason", reason);
        otpEvent.put("otp", otp);
        otpEvent.put("amount", transaction.getAmount());

        String eventId = resendCount == 0
                ? "transaction.otp.generated:" + transactionId
                : "transaction.otp.generated:" + transactionId + ":" + resendCount;

        otpEvent.put("eventId", eventId);

        // Publish and wait for Kafka acknowledgement.
        try {

            kafkaTemplate.send(
                    TRANSACTION_OTP_GENERATE_TOPIC,
                    transactionId,
                    otpEvent
            ).get(KAFKA_ACK_TIMEOUT_SECONDS, TimeUnit.SECONDS);

            log.info(
                    "OTP event acknowledged by Kafka for transaction {}. Resend count: {}",
                    transactionId,
                    resendCount
            );

        } catch (InterruptedException e) {

            Thread.currentThread().interrupt();

            throw new IllegalStateException(
                    "Interrupted while publishing OTP event for transaction: "
                            + transactionId,
                    e
            );

        } catch (ExecutionException | TimeoutException e) {

            throw new IllegalStateException(
                    "Failed to publish OTP event for transaction: " + transactionId,
                    e
            );
        }
    }
}
