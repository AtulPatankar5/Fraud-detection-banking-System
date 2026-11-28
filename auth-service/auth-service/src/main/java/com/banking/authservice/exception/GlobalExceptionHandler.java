package com.banking.authservice.exception;

import com.banking.authservice.response.ApiResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import java.util.stream.Collectors;

@RestControllerAdvice
public class GlobalExceptionHandler {


    private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);

    //1. Handle All Custom Business Exception
    @ExceptionHandler(BusinessException.class)
    public ResponseEntity<ApiResponse<Void>> handleBusinessException(BusinessException exception) {
        ErrorCode errorCode = exception.getErrorCode();

        HttpStatus status = getHttpStatus(errorCode);

        log.warn("Business exception: {} - {}", errorCode, exception.getMessage());

        return ResponseEntity.status(status).
                body(ApiResponse.failure(exception.getMessage(), errorCode, exception.getMessage()));
    }

    // ==========================================
    // Validation Exception Handler
    // ==========================================

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ApiResponse<Void>> handleValidationException(
            MethodArgumentNotValidException exception) {

        String details = exception.getBindingResult()
                .getFieldErrors()
                .stream()
                .map(error ->
                        error.getField() + ": " + error.getDefaultMessage())
                .collect(Collectors.joining(", "));

        return ResponseEntity
                .status(HttpStatus.BAD_REQUEST)
                .body(ApiResponse.failure(
                        "Validation failed",
                        ErrorCode.VALIDATION_FAILED,
                        details
                ));
    }

    // ==========================================
    // Invalid JSON Handler
    // ==========================================

    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<ApiResponse<Void>> handleInvalidJson(
            HttpMessageNotReadableException exception) {

        return ResponseEntity
                .status(HttpStatus.BAD_REQUEST)
                .body(ApiResponse.failure(
                        "Invalid request body",
                        ErrorCode.VALIDATION_FAILED,
                        "Request body is missing or contains invalid JSON"
                ));
    }

    // ==========================================
    // Database Exception Handler
    // ==========================================

    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<ApiResponse<Void>> handleDataIntegrityViolation(
            DataIntegrityViolationException exception) {

        return ResponseEntity
                .status(HttpStatus.CONFLICT)
                .body(ApiResponse.failure(
                        "Database constraint violation",
                        ErrorCode.DATA_INTEGRITY_VIOLATION,
                        "The requested record already exists or violates a database constraint"
                ));
    }

    // ==========================================
    // Generic Exception Handler
    // ==========================================

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ApiResponse<Void>> handleGenericException(
            Exception exception) {

        return ResponseEntity
                .status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body(ApiResponse.failure(
                        "An unexpected error occurred",
                        ErrorCode.INTERNAL_SERVER_ERROR,
                        "Please try again later"
                ));
    }

    private HttpStatus getHttpStatus(ErrorCode errorCode) {

        return switch (errorCode) {
            case EMAIL_ALREADY_EXISTS, VALIDATION_FAILED -> HttpStatus.BAD_REQUEST;
            case INVALID_CREDENTIALS, DATA_INTEGRITY_VIOLATION, INVALID_REFRESH_TOKEN -> HttpStatus.UNAUTHORIZED;
            case ACCOUNT_DISABLED -> HttpStatus.FORBIDDEN;
            case INTERNAL_SERVER_ERROR -> HttpStatus.INTERNAL_SERVER_ERROR;

        };
    }

}
