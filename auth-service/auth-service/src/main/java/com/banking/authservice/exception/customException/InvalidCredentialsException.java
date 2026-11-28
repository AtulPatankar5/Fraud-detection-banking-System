package com.banking.authservice.exception.customException;

import com.banking.authservice.exception.BusinessException;
import com.banking.authservice.exception.ErrorCode;

public class InvalidCredentialsException extends BusinessException {

    public InvalidCredentialsException(String message) {
        super(ErrorCode.INVALID_CREDENTIALS, message);
    }
}
