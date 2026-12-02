
package com.banking.transactionservice.service;

import com.banking.transactionservice.entity.OutboxMessage;
import com.banking.transactionservice.entity.OutboxStatus;
import com.banking.transactionservice.repository.OutboxMessageRepository;

import tools.jackson.databind.json.JsonMapper;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.concurrent.ExecutionException;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.TimeoutException;

@Component
@RequiredArgsConstructor
@Slf4j
public class OutboxPublisher {

    private final OutboxMessageRepository outboxMessageRepository;
    private final KafkaTemplate<String, Object> kafkaTemplate;
    private final JsonMapper jsonMapper;

    @Scheduled(fixedDelay = 5000)
    public void publishPendingEvents() {

        List<OutboxMessage> pendingEvents =
                outboxMessageRepository.findByStatusOrderByCreatedAtAsc(
                        OutboxStatus.PENDING
                );

        for (OutboxMessage event : pendingEvents) {
            publishEvent(event);
        }
    }

    private void publishEvent(OutboxMessage event) {

        try {
            // Convert stored JSON into an object for Kafka serialization
            Map<?, ?> payload = jsonMapper.readValue(
                    event.getPayload(),
                    Map.class
            );
            // Publish event and wait for Kafka acknowledgement
            kafkaTemplate.send(
                    event.getTopic(),
                    event.getMessageKey(),
                    payload
            ).get(10, TimeUnit.SECONDS);

            // Mark as published only after acknowledgement
            event.setStatus(OutboxStatus.PUBLISHED);
            event.setPublishedAt(java.time.LocalDateTime.now());

            outboxMessageRepository.save(event);

            log.info(
                    "Outbox event published successfully. ID: {}, Topic: {}",
                    event.getId(),
                    event.getTopic()
            );

        } catch (InterruptedException e) {

            Thread.currentThread().interrupt();
            recordFailure(event, e);

        } catch (ExecutionException | TimeoutException e) {

            recordFailure(event, e);

        } catch (Exception e) {

            recordFailure(event, e);
        }
    }

    private void recordFailure(OutboxMessage event, Exception exception) {

        event.setAttempts(event.getAttempts() + 1);

        outboxMessageRepository.save(event);

        log.error(
                "Outbox publishing failed. ID: {}, Attempts: {}",
                event.getId(),
                event.getAttempts(),
                exception
        );
    }
}
