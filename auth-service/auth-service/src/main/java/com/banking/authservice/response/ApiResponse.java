
package com.banking.authservice.response;

import com.banking.authservice.exception.ErrorCode;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

import java.time.Instant;

/**
 * Common response for success and failure.
 *
 * @param success   Indicates whether the request succeeded
 * @param message   Human-readable response message
 * @param data      Response payload
 * @param error     Machine-readable error code and details
 * @param timestamp UTC timestamp of the response
 * @param <T>       Generic response data type
 */
@JsonIgnoreProperties(ignoreUnknown = true)
public record ApiResponse<T>(
        boolean success,
        String message,
        T data,
        ErrorDetails error,
        Instant timestamp
) {

    // Success response
    public static <T> ApiResponse<T> success(String message, T data) {
        return new ApiResponse<>(
                true,
                message,
                data,
                null,
                Instant.now()
        );
    }

    // Failure response
    public static <T> ApiResponse<T> failure(
            String message,
            ErrorCode errorCode,
            String details
    ) {
        return new ApiResponse<>(
                false,
                message,
                null,
                new ErrorDetails(errorCode.name(), details),
                Instant.now()
        );
    }

    // Standard error details
    public record ErrorDetails(
            String code,
            String details
    ) {
    }
}
