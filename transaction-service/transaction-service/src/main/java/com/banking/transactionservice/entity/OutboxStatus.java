
package com.banking.transactionservice.entity;


/**
 * PENDING: Event is saved but not yet successfully published to Kafka.
 * PUBLISHED: Kafka acknowledged the event.
 */

public enum OutboxStatus {
    PENDING,
    PUBLISHED
}
