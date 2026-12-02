package com.banking.accountservice.exception.customExceptions;

import com.banking.accountservice.exception.BusinessException;
import com.banking.accountservice.exception.ErrorCode;

public class AccountNotActiveException extends BusinessException {

    public AccountNotActiveException(String message) {
        super(ErrorCode.ACCOUNT_INACTIVE, message);
    }
}
