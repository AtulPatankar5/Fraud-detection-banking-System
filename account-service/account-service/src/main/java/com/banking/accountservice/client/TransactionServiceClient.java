
package com.banking.accountservice.client;

import com.banking.accountservice.dto.TransactionHistoryResponse;
import com.banking.accountservice.response.ApiResponse;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

import java.util.List;

@FeignClient(
        name = "transaction-service",
        url = "${services.transaction.url}"
)
public interface TransactionServiceClient {

    @GetMapping("/api/v1/transactions/account/{accountNumber}/history")
    ApiResponse<List<TransactionHistoryResponse>> getTransactionHistory(
            @PathVariable("accountNumber") String accountNumber
    );
}
