package com.banking.accountservice.repository;

import com.banking.accountservice.entity.Account;
import com.banking.accountservice.entity.AccountStatus;
import jakarta.persistence.LockModeType;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

@Repository
public interface AccountRepository extends JpaRepository<Account, String> {
    boolean existsByEmail(String email);

    boolean existsByAccountNumber(String accountNumber);

    Optional<Account> findByAccountNumber(String accountNumber);

    // Acquires an exclusive database row lock
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
            SELECT a
            FROM Account a
            WHERE a.accountNumber = :accountNumber
            """)
    Optional<Account> findByAccountNumberForUpdate(
            @Param("accountNumber") String accountNumber
    );

    long countByAccountStatus(AccountStatus accountStatus);

    @Query("""
            SELECT COALESCE(SUM(a.balance), 0)
            FROM Account a
            """)
    BigDecimal getTotalBalance();

    Optional<Account> findByAccountNumberAndUserId(
            String accountNumber,
            Long userId
    );

    List<Account> findAllByUserId(Long userId);

    long countByUserId(Long userId);

    long countByUserIdAndAccountStatus(
            Long userId, AccountStatus accountStatus);

    @Query("""
                SELECT COALESCE(SUM(a.balance), 0)
                FROM Account a
                WHERE a.userId = :userId
            """)
    BigDecimal getTotalBalanceByUserId(@Param("userId") Long userId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
                SELECT a FROM Account a
                WHERE a.accountNumber = :accountNumber
                AND a.userId = :userId
            """)
    Optional<Account> findByAccountNumberAndUserIdForUpdate(
            @Param("accountNumber") String accountNumber,
            @Param("userId") Long userId
    );
}
