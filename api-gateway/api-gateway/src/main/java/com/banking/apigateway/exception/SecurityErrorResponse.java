
package com.banking.apigateway.exception;

public record SecurityErrorResponse(
        boolean success,
        String message,
        String errorCode
) {
}
