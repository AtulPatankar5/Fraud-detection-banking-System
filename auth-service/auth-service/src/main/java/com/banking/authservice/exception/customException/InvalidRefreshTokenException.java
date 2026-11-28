package com.banking.authservice.exception.customException;

import com.banking.authservice.exception.BusinessException;
import com.banking.authservice.exception.ErrorCode;

public class InvalidRefreshTokenException extends BusinessException {
    public InvalidRefreshTokenException(String message) {
        super(ErrorCode.INVALID_REFRESH_TOKEN, message);
    }
}
