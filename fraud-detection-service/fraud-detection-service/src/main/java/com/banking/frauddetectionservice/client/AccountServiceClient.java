package com.banking.frauddetectionservice.client;

import com.banking.frauddetectionservice.response.ApiResponse;
import jakarta.validation.Valid;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestHeader;

import java.math.BigDecimal;

@FeignClient(name = "account-service", url = "${account.service.url}")
public interface AccountServiceClient {

    @GetMapping("/api/v1/accounts/internal/{accountNumber}/balance")
    ApiResponse<BigDecimal> getBalance(
            @PathVariable String accountNumber,
            @RequestHeader("X-Internal-Service-Token") String serviceToken
    );
}
