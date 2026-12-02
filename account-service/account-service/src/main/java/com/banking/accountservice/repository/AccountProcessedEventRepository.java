package com.banking.accountservice.repository;

import com.banking.accountservice.entity.AccountProcessedEvent;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

@Repository
public interface AccountProcessedEventRepository
        extends JpaRepository<AccountProcessedEvent, String> {

    @Modifying
    @Query(value = """
        INSERT IGNORE INTO account_processed_events
        (transaction_id, event_id, event_type, processed_at)
        VALUES (:transactionId, :eventId, :eventType, CURRENT_TIMESTAMP)
        """, nativeQuery = true)
    int insertIfAbsent(
            @Param("transactionId") String transactionId,
            @Param("eventId") String eventId,
            @Param("eventType") String eventType
    );
}