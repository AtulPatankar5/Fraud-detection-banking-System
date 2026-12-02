package com.banking.transactionservice.repository;

import com.banking.transactionservice.entity.Transaction;
import com.banking.transactionservice.entity.TransactionStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface TransactionRepository extends JpaRepository<Transaction, String> {

    List<Transaction> findBySenderAccountNumberOrderByCreatedAtDesc(String accountNumber);


    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("""
            UPDATE Transaction t
            SET t.status = :newStatus,
                t.email = :email
            WHERE t.id = :transactionId
              AND t.status = :expectedStatus
            """)
    int updateToPendingVerificationIfProcessing(
            @Param("transactionId") String transactionId,
            @Param("email") String email,
            @Param("expectedStatus") TransactionStatus expectedStatus,
            @Param("newStatus") TransactionStatus newStatus
    );


    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("""
        UPDATE Transaction t
        SET t.status = :newStatus,
            t.completedAt = :completedAt
        WHERE t.id = :transactionId
          AND t.status = :expectedStatus
        """)
    int updateStatusIfCurrent(
            @Param("transactionId") String transactionId,
            @Param("expectedStatus") TransactionStatus expectedStatus,
            @Param("newStatus") TransactionStatus newStatus,
            @Param("completedAt") LocalDateTime completedAt
    );
}
