
package com.banking.transactionservice.repository;

import com.banking.transactionservice.entity.OutboxMessage;
import com.banking.transactionservice.entity.OutboxStatus;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface OutboxMessageRepository
        extends JpaRepository<OutboxMessage, String> {

    List<OutboxMessage> findByStatusOrderByCreatedAtAsc(
            OutboxStatus status
    );
}
