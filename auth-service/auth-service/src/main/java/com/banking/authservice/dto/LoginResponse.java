
package com.banking.authservice.dto;

public record LoginResponse(

        String accessToken,

        String refreshToken,

        String tokenType,

        long expiresIn,

        Long userId,

        String fullName,

        String email,

        String role
) {
}
