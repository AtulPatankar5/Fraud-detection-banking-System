
package com.banking.accountservice.service;

import com.banking.accountservice.entity.Account;
import com.banking.accountservice.entity.AccountReport;
import com.banking.accountservice.entity.ReportStatus;
import com.banking.accountservice.repository.AccountReportRepository;
import com.banking.accountservice.repository.AccountRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.file.Path;
import java.nio.file.Paths;

@Service
@RequiredArgsConstructor
@Slf4j
public class AccountReportService {

    private final AccountReportRepository reportRepository;
    private final ReportGenerationWorker reportGenerationWorker;

    public AccountReport requestReport(String requestedBy) {

        AccountReport report = AccountReport.builder()
                .requestedBy(requestedBy)
                .status(ReportStatus.PENDING)
                .build();

        report = reportRepository.save(report);

        reportGenerationWorker.generateReportAsync(report.getId());

        return report;
    }
}
