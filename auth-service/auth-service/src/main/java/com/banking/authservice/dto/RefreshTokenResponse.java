
package com.banking.authservice.dto;

public record RefreshTokenResponse(

        String accessToken,

        String refreshToken,

        String tokenType,

        long expiresIn

) {
}
