
package com.banking.apigateway.security;

import com.banking.apigateway.exception.TokenRevokedException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.annotation.web.reactive.EnableWebFluxSecurity;
import org.springframework.security.config.web.server.ServerHttpSecurity;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwtValidators;
import org.springframework.security.oauth2.jwt.NimbusReactiveJwtDecoder;
import org.springframework.security.oauth2.jwt.ReactiveJwtDecoder;
import org.springframework.security.web.server.SecurityWebFilterChain;
import org.springframework.data.redis.core.ReactiveStringRedisTemplate;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtException;
import reactor.core.publisher.Mono;

import javax.crypto.SecretKey;
import javax.crypto.spec.SecretKeySpec;
import java.util.Base64;

@Configuration
@EnableWebFluxSecurity
public class SecurityConfig {

    private final CustomAuthenticationEntryPoint authenticationEntryPoint;

    public SecurityConfig(
            CustomAuthenticationEntryPoint authenticationEntryPoint) {
        this.authenticationEntryPoint = authenticationEntryPoint;
    }

    @Bean
    public SecurityWebFilterChain securityWebFilterChain(
            ServerHttpSecurity http) {

        return http
                // Disable CSRF for our stateless REST APIs
                .csrf(ServerHttpSecurity.CsrfSpec::disable)

                // Disable browser-based authentication mechanisms
                .httpBasic(ServerHttpSecurity.HttpBasicSpec::disable)
                .formLogin(ServerHttpSecurity.FormLoginSpec::disable)

                // Define authorization rules
                .authorizeExchange(exchange -> exchange

                        // Public health endpoint
                        .pathMatchers(
                                "/actuator/health",
                                "/api/v1/auth/register",
                                "/api/v1/auth/login",
                                "/api/v1/auth/refresh"
                        ).permitAll()

                        // All other endpoints require authentication
                        .anyExchange().authenticated()
                )

                // Enable JWT authentication
                .oauth2ResourceServer(oauth2 ->
                        oauth2
                                .jwt(jwt -> {})
                                .authenticationEntryPoint(authenticationEntryPoint)
                )

                .build();
    }

    //Validates incoming JWT tokens

    @Bean
    public ReactiveJwtDecoder jwtDecoder(
            @Value("${security.jwt.secret}") String secret,
            ReactiveStringRedisTemplate redisTemplate) {

        byte[] keyBytes = Base64.getDecoder().decode(secret);

        if (keyBytes.length < 32) {
            throw new IllegalArgumentException(
                    "JWT secret must contain at least 256 bits"
            );
        }

        SecretKey secretKey = new SecretKeySpec(
                keyBytes,
                "HmacSHA256"
        );

        // Step 1: Validate JWT signature
        NimbusReactiveJwtDecoder decoder =
                NimbusReactiveJwtDecoder
                        .withSecretKey(secretKey)
                        .macAlgorithm(MacAlgorithm.HS256)
                        .build();

        // Step 2: Validate standard JWT claims
        decoder.setJwtValidator(JwtValidators.createDefault());

        // Step 3: Check Redis denylist
        return token -> decoder.decode(token)
                .flatMap(jwt -> {

                    String jwtId = jwt.getId();

                    if (jwtId == null || jwtId.isBlank()) {
                        return Mono.error(
                                new JwtException("JWT ID (jti) is missing")
                        );
                    }

                    String redisKey = "jwt:denylist:" + jwtId;

                    return redisTemplate.hasKey(redisKey)
                            .flatMap(revoked -> {

                                if (Boolean.TRUE.equals(revoked)) {
                                    return Mono.error(
                                            new TokenRevokedException(
                                                    "Access token has been revoked. Please login again."
                                            )
                                    );
                                }

                                return Mono.just(jwt);
                            });
                });
    }

}
