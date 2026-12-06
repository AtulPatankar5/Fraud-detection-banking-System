
package com.banking.accountservice.repository;

import com.banking.accountservice.entity.AccountReport;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface AccountReportRepository
        extends JpaRepository<AccountReport, String> {
}
