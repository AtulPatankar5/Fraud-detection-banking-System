package com.banking.authservice.exception;

public enum ErrorCode {

    // Registration
    EMAIL_ALREADY_EXISTS,

    // Authentication
    INVALID_CREDENTIALS,
    ACCOUNT_DISABLED,

    // Validation
    VALIDATION_FAILED,

    // General
    DATA_INTEGRITY_VIOLATION,
    INTERNAL_SERVER_ERROR,

    INVALID_REFRESH_TOKEN
}
