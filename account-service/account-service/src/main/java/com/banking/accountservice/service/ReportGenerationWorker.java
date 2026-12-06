package com.banking.accountservice.service;

import com.banking.accountservice.entity.Account;
import com.banking.accountservice.entity.AccountReport;
import com.banking.accountservice.entity.ReportStatus;
import com.banking.accountservice.repository.AccountReportRepository;
import com.banking.accountservice.repository.AccountRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

import java.io.BufferedWriter;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.time.LocalDateTime;
import java.util.List;
import java.util.concurrent.CompletableFuture;

@Service
@RequiredArgsConstructor
@Slf4j
public class ReportGenerationWorker {

    private final AccountRepository accountRepository;
    private final AccountReportRepository reportRepository;

    private static final Path REPORT_DIRECTORY = Paths.get("generated-reports");

    @Async("reportTaskExecutor")
    public CompletableFuture<Void> generateReportAsync(String reportId) {

        log.info("Generating report {} on thread {}",
                reportId, Thread.currentThread().getName());

        try {
            AccountReport report = reportRepository.findById(reportId)
                    .orElseThrow(() ->
                            new IllegalArgumentException("Report not found"));

            report.setStatus(ReportStatus.PROCESSING);
            reportRepository.save(report);

            List<Account> accounts = accountRepository.findAll();

            Files.createDirectories(REPORT_DIRECTORY);

            Path filePath = REPORT_DIRECTORY.resolve(
                    "account-report-" + reportId + ".csv");

            try (BufferedWriter writer = Files.newBufferedWriter(
                    filePath, StandardCharsets.UTF_8)) {

                writer.write("Account Number,Account Holder,Email,Phone,"
                        + "Account Type,Account Status,Balance,"
                        + "Daily Transaction Limit,Created At");

                writer.newLine();

                for (Account account : accounts) {
                    writer.write(String.join(",",
                            csv(account.getAccountNumber()),
                            csv(account.getAccountHolderName()),
                            csv(account.getEmail()),
                            csv(account.getPhone()),
                            csv(account.getAccountType().name()),
                            csv(account.getAccountStatus().name()),
                            csv(account.getBalance().toPlainString()),
                            csv(account.getDailyTransactionLimit().toPlainString()),
                            csv(account.getCreatedAt() == null
                                    ? "" : account.getCreatedAt().toString())
                    ));

                    writer.newLine();
                }
            }

            report.setFilePath(filePath.toAbsolutePath().toString());
            report.setStatus(ReportStatus.COMPLETED);
            report.setCompletedAt(LocalDateTime.now());
            reportRepository.save(report);

            log.info("Report {} completed on thread {}",
                    reportId, Thread.currentThread().getName());

        } catch (Exception exception) {

            log.error("Report {} failed", reportId, exception);

            reportRepository.findById(reportId).ifPresent(report -> {
                report.setStatus(ReportStatus.FAILED);
                report.setErrorMessage(exception.getMessage());
                reportRepository.save(report);
            });
        }

        return CompletableFuture.completedFuture(null);
    }

    private String csv(String value) {
        if (value == null) {
            return "";
        }

        return "\"" + value.replace("\"", "\"\"") + "\"";
    }
}
