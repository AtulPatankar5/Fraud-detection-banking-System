package com.banking.authservice.exception.customException;

import com.banking.authservice.exception.BusinessException;
import com.banking.authservice.exception.ErrorCode;

public class EmailAlreadyExistsException extends BusinessException {
    public EmailAlreadyExistsException( String message) {
        super(ErrorCode.EMAIL_ALREADY_EXISTS, message);
    }
}
