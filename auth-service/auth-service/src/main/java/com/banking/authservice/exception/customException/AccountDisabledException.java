package com.banking.authservice.exception.customException;

import com.banking.authservice.exception.BusinessException;
import com.banking.authservice.exception.ErrorCode;

public class AccountDisabledException extends BusinessException {

    public AccountDisabledException(String message) {
        super(ErrorCode.ACCOUNT_DISABLED, message);
    }
}