
package com.banking.apigateway.exception;

import org.springframework.security.oauth2.server.resource.InvalidBearerTokenException;

public class TokenRevokedException extends InvalidBearerTokenException {

    public TokenRevokedException(String message) {
        super(message);
    }
}
