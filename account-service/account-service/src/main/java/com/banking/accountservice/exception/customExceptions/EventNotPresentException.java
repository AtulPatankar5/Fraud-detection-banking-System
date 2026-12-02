package com.banking.accountservice.exception.customExceptions;

import com.banking.accountservice.exception.BusinessException;
import com.banking.accountservice.exception.ErrorCode;

public class EventNotPresentException extends BusinessException {

    public EventNotPresentException(String message) {
        super(ErrorCode.EVENT_NOT_PRESENT, message);
    }
}
