
package com.banking.accountservice.controller;

import com.banking.accountservice.entity.AccountReport;
import com.banking.accountservice.entity.ReportStatus;
import com.banking.accountservice.repository.AccountReportRepository;
import com.banking.accountservice.response.ApiResponse;
import com.banking.accountservice.service.AccountReportService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.core.io.Resource;
import org.springframework.core.io.FileSystemResource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ContentDisposition;

import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.Files;

@RestController
@RequestMapping("/api/v1/accounts/reports")
@RequiredArgsConstructor
public class AccountReportController {

    private final AccountReportService accountReportService;
    private final AccountReportRepository reportRepository;

    @PostMapping
    public ResponseEntity<ApiResponse<AccountReport>> generateReport(
            @RequestParam String requestedBy) {

        AccountReport report = accountReportService.requestReport(requestedBy);

        return ResponseEntity.ok(
                ApiResponse.success(
                        "Report Generation initiated",
                        report
                ));

    }

    @GetMapping("/{reportId}")
    public ResponseEntity<ApiResponse<AccountReport>> getReportStatus(
            @PathVariable String reportId) {

        return reportRepository.findById(reportId)
                .map(report -> ResponseEntity.ok(
                        ApiResponse.success("Report status fetched successfully", report)
                ))
                .orElseGet(() -> ResponseEntity.notFound().build());
    }


    @GetMapping("/{reportId}/download")
    public ResponseEntity<Resource> downloadReport(
            @PathVariable String reportId) {

        AccountReport report = reportRepository.findById(reportId)
                .orElseThrow(() ->
                        new IllegalArgumentException("Report not found"));

        // Report must be completed before downloading
        if (report.getStatus() != ReportStatus.COMPLETED
                || report.getFilePath() == null) {
            return ResponseEntity.status(HttpStatus.CONFLICT).build();
        }

        try {
            Path allowedDirectory = Paths.get("generated-reports")
                    .toAbsolutePath()
                    .normalize();

            Path filePath = Paths.get(report.getFilePath())
                    .toAbsolutePath()
                    .normalize();

            // Prevent accessing files outside the report directory
            if (!filePath.startsWith(allowedDirectory)) {
                return ResponseEntity.badRequest().build();
            }

            if (!Files.isRegularFile(filePath)) {
                return ResponseEntity.notFound().build();
            }

            Resource resource = new FileSystemResource(filePath);

            return ResponseEntity.ok()
                    .contentType(MediaType.parseMediaType("text/csv"))
                    .header(
                            HttpHeaders.CONTENT_DISPOSITION,
                            ContentDisposition.attachment()
                                    .filename(filePath.getFileName().toString())
                                    .build()
                                    .toString()
                    )
                    .body(resource);

        } catch (Exception exception) {
            return ResponseEntity.internalServerError().build();
        }
    }

}
