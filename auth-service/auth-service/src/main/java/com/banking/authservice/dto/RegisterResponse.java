package com.banking.authservice.dto;

public record RegisterResponse(
        Long userId,
        String fullName,
        String email,
        String message
) {}
