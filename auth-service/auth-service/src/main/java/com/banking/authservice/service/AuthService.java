package com.banking.authservice.service;

import com.banking.authservice.dto.*;
import com.banking.authservice.entity.AuthUser;
import com.banking.authservice.entity.RefreshToken;
import com.banking.authservice.entity.Role;
import com.banking.authservice.exception.customException.AccountDisabledException;
import com.banking.authservice.exception.customException.EmailAlreadyExistsException;
import com.banking.authservice.exception.customException.InvalidCredentialsException;
import com.banking.authservice.exception.customException.InvalidRefreshTokenException;
import com.banking.authservice.repository.RefreshTokenRepository;
import com.banking.authservice.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.security.oauth2.jwt.Jwt;

import java.time.Duration;
import java.time.Instant;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    private final JwtService jwtService;

    private final RefreshTokenService refreshTokenService;

    private final RefreshTokenRepository refreshTokenRepository;

    private final JwtDenylistService jwtDenylistService;

    @Value("${security.jwt.expiration}")
    private long jwtExpiration;

    @Transactional
    public RegisterResponse registerUser(RegisterRequest registerRequest) {

        //1. Normalize email
        String email = registerRequest.getEmail().trim().toLowerCase();

        //2. Check Duplicate email
        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw new EmailAlreadyExistsException("Email already exists for some other user");
        }

        //3.Create User
        AuthUser authUser = new AuthUser();
        authUser.setEmail(email);
        authUser.setFullName(registerRequest.getFullName());

        //4. hash Password
        authUser.setPassword(passwordEncoder.encode(registerRequest.getPassword()));

        authUser.setRole(Role.USER);
        authUser.setEnabled(true);

        AuthUser savedUser = userRepository.save(authUser);
        return new RegisterResponse(
                savedUser.getId(),
                savedUser.getFullName(),
                savedUser.getEmail(),
                "User Registered Successfully"
        );
    }


    public LoginResponse login(LoginRequest request) {

        // 1. Normalize email
        String email = request.email().trim().toLowerCase();

        // 2. Find user
        AuthUser user = userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() ->
                        new InvalidCredentialsException(
                                "Invalid email or password"
                        )
                );

        // 3. Check account status
        if (!user.isEnabled()) {
            throw new AccountDisabledException(
                    "Your account has been disabled"
            );
        }

        // 4. Verify password using BCrypt
        if (!passwordEncoder.matches(
                request.password(),
                user.getPassword())) {

            throw new InvalidCredentialsException(
                    "Invalid email or password"
            );
        }

        // 5. Generate JWT
        String accessToken = jwtService.generateToken(
                user.getId(),
                user.getEmail(),
                user.getRole().name()
        );

        String refreshToken =
                refreshTokenService.createRefreshToken(user);

        // 6. Return login response
        return new LoginResponse(
                accessToken,
                refreshToken,
                "Bearer",
                jwtService.getExpirationInSeconds(),
                user.getId(),
                user.getFullName(),
                user.getEmail(),
                user.getRole().name()
        );
    }


    @Transactional(noRollbackFor = InvalidRefreshTokenException.class)
    public RefreshTokenResponse refreshToken(
            RefreshTokenRequest request) {

        String tokenHash = refreshTokenService.hashToken(
                request.refreshToken()
        );

        RefreshToken existingToken = refreshTokenRepository
                .findByTokenHash(tokenHash)
                .orElseThrow(() ->
                        new InvalidRefreshTokenException(
                                "Invalid refresh token"
                        )
                );

        // Detect reuse of an already revoked token
        if (existingToken.isRevoked()) {

            refreshTokenRepository.revokeAllByFamilyId(
                    existingToken.getFamilyId(),
                    Instant.now()
            );

            throw new InvalidRefreshTokenException(
                    "Refresh token reuse detected. Please login again."
            );
        }

        if (existingToken.isExpired()) {
            throw new InvalidRefreshTokenException(
                    "Refresh token has expired"
            );
        }

        // Atomically revoke the current token
        int updated = refreshTokenRepository.revokeToken(
                existingToken.getId(),
                Instant.now()
        );

        if (updated != 1) {

            // Another request may have rotated this token concurrently.
            refreshTokenRepository.revokeAllByFamilyId(
                    existingToken.getFamilyId(),
                    Instant.now()
            );

            throw new InvalidRefreshTokenException(
                    "Refresh token reuse detected. Please login again."
            );
        }

        AuthUser user = existingToken.getUser();

        if (!user.isEnabled()) {
            throw new AccountDisabledException(
                    "User account is disabled"
            );
        }

        String newAccessToken = jwtService.generateToken(user.getId(), user.getEmail(), user.getRole().name());

        String newRefreshToken =
                refreshTokenService.createRefreshToken(
                        user,
                        existingToken.getFamilyId()
                );

        return new RefreshTokenResponse(
                newAccessToken,
                newRefreshToken,
                "Bearer",
                jwtExpiration / 1000
        );


    }


    @Transactional
    public void logout(
            RefreshTokenRequest request,
            Jwt accessJwt) {

        // 1. Revoke current access JWT in Redis
        String jwtId = accessJwt.getId();

        if (jwtId == null || accessJwt.getExpiresAt() == null) {
            throw new InvalidCredentialsException(
                    "Access token is missing required claims"
            );
        }

        Duration remainingTime = Duration.between(
                Instant.now(),
                accessJwt.getExpiresAt()
        );

        jwtDenylistService.revokeToken(
                jwtId,
                remainingTime
        );

        // 2. Hash incoming refresh token
        String tokenHash = refreshTokenService.hashToken(
                request.refreshToken()
        );

        // 3. Find refresh token
        RefreshToken refreshToken = refreshTokenRepository
                .findByTokenHash(tokenHash)
                .orElseThrow(() ->
                        new InvalidRefreshTokenException(
                                "Invalid refresh token"
                        )
                );

        // 4. Revoke entire refresh-token family
        refreshTokenRepository.revokeAllByFamilyId(
                refreshToken.getFamilyId(),
                Instant.now()
        );
    }
}
