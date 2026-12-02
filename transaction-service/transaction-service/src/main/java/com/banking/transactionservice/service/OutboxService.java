
package com.banking.transactionservice.service;

import com.banking.transactionservice.entity.OutboxMessage;
import com.banking.transactionservice.entity.OutboxStatus;
import com.banking.transactionservice.repository.OutboxMessageRepository;

import tools.jackson.core.JacksonException;
import tools.jackson.databind.json.JsonMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Slf4j
public class OutboxService {

    private final OutboxMessageRepository outboxMessageRepository;
    private final JsonMapper jsonMapper;

    @Transactional
    public void saveEvent(
            String aggregateId,
            String topic,
            String messageKey,
            Object event
    ) {

        try {
            // Convert Java event object into JSON
            String payload = jsonMapper.writeValueAsString(event);
            // Create outbox record
            OutboxMessage outboxMessage = new OutboxMessage();

            outboxMessage.setAggregateId(aggregateId);
            outboxMessage.setTopic(topic);
            outboxMessage.setMessageKey(messageKey);
            outboxMessage.setPayload(payload);
            outboxMessage.setStatus(OutboxStatus.PENDING);
            outboxMessage.setAttempts(0);

            // Save event in database
            outboxMessageRepository.save(outboxMessage);

            log.info(
                    "Outbox event saved. Topic: {}, Aggregate ID: {}",
                    topic,
                    aggregateId
            );

        } catch (JacksonException e) {
            log.error("Failed to serialize outbox event", e);
            throw new IllegalStateException(
                    "Unable to serialize event for outbox", e
            );
        }
    }
}
