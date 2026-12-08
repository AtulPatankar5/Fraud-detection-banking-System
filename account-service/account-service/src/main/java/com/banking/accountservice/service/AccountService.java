package com.banking.accountservice.service;

import com.banking.accountservice.client.NotificationServiceClient;
import com.banking.accountservice.client.TransactionServiceClient;
import com.banking.accountservice.dto.*;
import com.banking.accountservice.entity.Account;
import com.banking.accountservice.entity.AccountStatus;
import com.banking.accountservice.entity.AccountType;
import com.banking.accountservice.exception.customExceptions.*;
import com.banking.accountservice.repository.AccountProcessedEventRepository;
import com.banking.accountservice.repository.AccountRepository;
import com.banking.accountservice.response.ApiResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.security.SecureRandom;
import java.util.List;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.CompletionException;
import java.util.concurrent.Executor;

@Service
@Slf4j
@RequiredArgsConstructor
public class AccountService {

    private final AccountRepository accountRepository;

    private final AccountProcessedEventRepository processedEventRepository;

    private static SecureRandom random = new SecureRandom();

    private final NotificationServiceClient notificationServiceClient;

    private final TransactionServiceClient transactionServiceClient;

    @Qualifier("dashboardExecutor")
    private final Executor dashboardExecutor;

    public BigDecimal getAccountBalanceForInternalService(String accountNumber) {

        Account account = getAccountOrThrow(accountNumber);

        return account.getBalance();
    }

    @Transactional
    public AccountResponse createAccount(CreateAccountRequest request, Long userId) {
        log.info("Creating account request {}", request.getEmail());
        if (accountRepository.existsByEmail(request.getEmail())) {
            throw new AccountAlreadyPresent("Account already exists for email " + request.getEmail());
        }

        Account account = new Account();
        account.setUserId(userId);
        account.setEmail(request.getEmail());
        account.setAccountHolderName(request.getAccountHolderName());
        account.setAccountType(request.getAccountType());
        account.setBalance(request.getInitialDeposit());
        account.setPhone(request.getPhone());
        account.setAccountStatus(AccountStatus.ACTIVE);
        account.setAccountNumber(generateAccountNumber());
        account.setDailyTransactionLimit(
                request.getAccountType() == AccountType.SAVINGS ? new BigDecimal("100000") : new BigDecimal("500000"));
        Account savedAccount = accountRepository.save(account);
        log.info("Account {} created : ", savedAccount.getAccountNumber());

        return mapToResponse(savedAccount);
    }

    // generate Unique 12 digit account number
    private String generateAccountNumber() {
        String accountNumber;
        do {
            long number = random.nextLong(1_000_000_000_000L);
            accountNumber = String.format("%012d", number);

        } while (accountRepository.existsByAccountNumber(accountNumber));

        return accountNumber;
    }

    private AccountResponse mapToResponse(Account savedAccount) {

        AccountResponse accountResponse = new AccountResponse();
        accountResponse.setId(savedAccount.getId());
        accountResponse.setAccountNumber(savedAccount.getAccountNumber());
        accountResponse.setEmail(savedAccount.getEmail());
        accountResponse.setAccountHolderName(savedAccount.getAccountHolderName());
        accountResponse.setAccountType(savedAccount.getAccountType());
        accountResponse.setBalance(savedAccount.getBalance());
        accountResponse.setPhone(savedAccount.getPhone());
        accountResponse.setAccountStatus(savedAccount.getAccountStatus());
        accountResponse.setDailyTransactionLimit(savedAccount.getDailyTransactionLimit());
        accountResponse.setCreatedAt(savedAccount.getCreatedAt());

        return accountResponse;
    }

    @Transactional(readOnly = true)
    public AccountResponse getAccountByAccountNumber(
            String accountNumber,
            Long userId) {

        Account account = accountRepository
                .findByAccountNumberAndUserId(accountNumber, userId)
                .orElseThrow(() ->
                        new AccountNotFoundException("Account not found"));

        return mapToResponse(account);
    }

    /**
     * Get account by AccountNumber
     *
     * @param accountNumber
     * @return
     */
    @Transactional(readOnly = true)
    public BigDecimal getBalance(String accountNumber, Long userId) {

        Account account = accountRepository
                .findByAccountNumberAndUserId(accountNumber, userId)
                .orElseThrow(() ->
                        new AccountNotFoundException("Account not found"));

        return account.getBalance();
    }

    /**
     * Block Account - called by Fraud Detection Service via kafka
     *
     * @param accountNumber
     */
    @Transactional
    public void blockAccount(String accountNumber) {
        log.info("Blocking account for account number {}", accountNumber);
        Account account = getAccountForUpdate(accountNumber);
        account.setAccountStatus(AccountStatus.BLOCKED);
        accountRepository.save(account);
        log.info("Account {} blocked", accountNumber);
    }

    /**
     * Called by Transaction service.
     * Deduct balance for sender Account
     *
     * @param accountNumber
     * @param amount
     */

    @Transactional
    public void debitBalance(
            String accountNumber,
            BigDecimal amount,
            Long userId) {

        log.info(
                "Deducting balance for account {} and user {}",
                accountNumber, userId
        );

        if (amount == null || amount.compareTo(BigDecimal.ZERO) <= 0) {
            throw new IllegalArgumentException(
                    "Deduction amount must be greater than zero"
            );
        }

        // Fetch account only if it belongs to the authenticated user.
        // Pessimistic write lock is preserved.
        Account account = accountRepository
                .findByAccountNumberAndUserIdForUpdate(accountNumber, userId)
                .orElseThrow(() ->
                        new AccountNotFoundException("Account not found")
                );

        if (account.getAccountStatus() != AccountStatus.ACTIVE) {
            throw new AccountNotActiveException(
                    "Account status is not ACTIVE"
            );
        }

        if (account.getBalance().compareTo(amount) < 0) {
            throw new InsufficientBalanceException(
                    "Insufficient balance for account number " + accountNumber
            );
        }

        account.setBalance(account.getBalance().subtract(amount));

        accountRepository.save(account);

        log.info(
                "Deduction successful. New balance: {}",
                account.getBalance()
        );
    }

    /**
     *
     * @param accountNumber
     * @param amount
     */
    @Transactional
    public void creditBalance(String accountNumber, BigDecimal amount) {

        log.info("Credit initiated for account {}", accountNumber);

        if (amount == null || amount.compareTo(BigDecimal.ZERO) <= 0) {
            throw new IllegalArgumentException("Credit amount must be greater than zero");
        }

        Account account = getAccountForUpdate(accountNumber);

        account.setBalance(account.getBalance().add(amount));

        accountRepository.save(account);

        log.info("Credit successful for account {}. New balance: {}",
                accountNumber, account.getBalance());
    }


    @Transactional
    public void creditBalanceForEvent(String transactionId, String eventId, String accountNumber, BigDecimal amount) {

        if (transactionId == null || transactionId.isBlank()) {
            throw new IllegalArgumentException("Transaction ID cannot be empty");
        }

        if (eventId == null || eventId.isBlank()) {
            throw new EventNotPresentException("Event ID cannot be empty");
        }

        int inserted = processedEventRepository.insertIfAbsent(
                transactionId,
                eventId,
                "TRANSACTION_COMPLETED"
        );

        if (inserted == 0) {
            log.warn(
                    "Transaction already processed. Skipping duplicate credit. Transaction ID: {}, Event ID: {}",
                    transactionId, eventId
            );
            return;
        }

        log.info("Processing transaction event: {}", eventId);

        creditBalance(accountNumber, amount);

        log.info("Transaction event processed successfully: {}", eventId);
    }

    private Account getAccountOrThrow(String accountNumber) {

        return accountRepository.findByAccountNumber(accountNumber)
                .orElseThrow(() -> new AccountNotFoundException(
                        "Account not found with account number: " + accountNumber));
    }

    private Account getAccountForUpdate(String accountNumber) {

        return accountRepository.findByAccountNumberForUpdate(accountNumber)
                .orElseThrow(() -> new AccountNotFoundException(
                        "Account not found with account number: " + accountNumber));
    }


    public AccountDashboardResponse getDashboardSummary(
            Long userId, String role) {

        log.info("Starting dashboard queries on thread: {}",
                Thread.currentThread().getName());

        boolean isAdmin = "ADMIN".equals(role);

        CompletableFuture<Long> totalAccountsFuture =
                CompletableFuture.supplyAsync(() -> {

                    log.info("Total accounts query running on thread: {}",
                            Thread.currentThread().getName());

                    return isAdmin
                            ? accountRepository.count()
                            : accountRepository.countByUserId(userId);

                }, dashboardExecutor);

        CompletableFuture<Long> activeAccountsFuture =
                CompletableFuture.supplyAsync(() -> {

                    log.info("Active accounts query running on thread: {}",
                            Thread.currentThread().getName());

                    return isAdmin
                            ? accountRepository.countByAccountStatus(
                            AccountStatus.ACTIVE)
                            : accountRepository.countByUserIdAndAccountStatus(
                            userId, AccountStatus.ACTIVE);

                }, dashboardExecutor);

        CompletableFuture<BigDecimal> totalBalanceFuture =
                CompletableFuture.supplyAsync(() -> {

                    log.info("Total balance query running on thread: {}",
                            Thread.currentThread().getName());

                    return isAdmin
                            ? accountRepository.getTotalBalance()
                            : accountRepository.getTotalBalanceByUserId(userId);

                }, dashboardExecutor);

        CompletableFuture.allOf(
                totalAccountsFuture,
                activeAccountsFuture,
                totalBalanceFuture
        ).join();

        return AccountDashboardResponse.builder()
                .totalAccounts(totalAccountsFuture.join())
                .activeAccounts(activeAccountsFuture.join())
                .totalBalance(totalBalanceFuture.join())
                .build();
    }


    public AccountTransactionDashboardResponse getAccountTransactionDashboard(
            String accountNumber, Long userId) {

        // Step 1: Validate account ownership synchronously
        AccountResponse account =
                getAccountByAccountNumber(accountNumber, userId);

        // Step 2: Fetch transaction history asynchronously
        CompletableFuture<List<TransactionHistoryResponse>> transactionsFuture =
                CompletableFuture.supplyAsync(() -> {

                    ApiResponse<List<TransactionHistoryResponse>> response =
                            transactionServiceClient.getTransactionHistory(accountNumber);

                    if (response == null || !response.success()) {
                        throw new RuntimeException(
                                "Unable to fetch transaction history"
                        );
                    }

                    return response.data();

                }, dashboardExecutor);

        // Step 3: Build dashboard
        return AccountTransactionDashboardResponse.builder()
                .account(account)
                .transactions(transactionsFuture.join())
                .build();
    }


    public AccountNotificationDashboardResponse getAccountNotificationDashboard(
            String accountNumber, Long userId) {

        // Step 1: Validate account ownership synchronously
        AccountResponse account =
                getAccountByAccountNumber(accountNumber, userId);

        // Step 2: Fetch notification preferences asynchronously
        CompletableFuture<NotificationPreferenceResponse> preferencesFuture =
                CompletableFuture.supplyAsync(
                        () -> notificationServiceClient.getPreferences(
                                account.getEmail()
                        ),
                        dashboardExecutor
                );

        // Step 3: Build dashboard
        return AccountNotificationDashboardResponse.builder()
                .account(account)
                .notificationPreferences(preferencesFuture.join())
                .build();
    }
}
