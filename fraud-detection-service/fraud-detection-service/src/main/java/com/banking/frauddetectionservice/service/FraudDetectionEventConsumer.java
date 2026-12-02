package com.banking.frauddetectionservice.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.stereotype.Service;

import java.util.Map;

@Slf4j
@Service
@RequiredArgsConstructor
public class FraudDetectionEventConsumer {

    private final FraudDetectionService fraudDetectionService;

    /**
     * Listens to transaction.initiated topic
     * Every transaction goes to fraud check before completing
     * 
     * @param payload
     */
    @KafkaListener(topics = "transaction.initiated")
    public void consumeTransactionInitiated(@Payload Map<String, Object> payload) {

        log.info(
                "Received transaction for Fraud Check: {}",
                payload.get("transactionId"));

        fraudDetectionService.checkTransaction(payload);

        log.info(
                "Fraud check completed for transaction: {}",
                payload.get("transactionId"));
    }
}
