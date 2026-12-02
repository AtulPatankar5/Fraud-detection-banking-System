
package com.banking.apigateway.security;

import com.banking.apigateway.config.PayloadSecurityProperties;
import com.banking.apigateway.exception.SecurityErrorResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.cloud.gateway.filter.GatewayFilterChain;
import org.springframework.cloud.gateway.filter.GlobalFilter;
import org.springframework.core.Ordered;
import org.springframework.core.io.buffer.DataBuffer;
import org.springframework.core.io.buffer.DataBufferLimitException;
import org.springframework.core.io.buffer.DataBufferUtils;
import org.springframework.data.redis.core.ReactiveStringRedisTemplate;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.server.reactive.ServerHttpRequest;
import org.springframework.http.server.reactive.ServerHttpRequestDecorator;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ServerWebExchange;
import reactor.core.publisher.Flux;
import reactor.core.publisher.Mono;
import tools.jackson.databind.ObjectMapper;

import java.time.Duration;
import java.time.Instant;
import java.util.regex.Pattern;

@Slf4j
@Component
@RequiredArgsConstructor
public class PayloadIntegrityFilter implements GlobalFilter, Ordered {

    private final PayloadSecurityProperties properties;
    private final ReactiveStringRedisTemplate redisTemplate;
    private final ObjectMapper objectMapper;

    private static final int MAX_PAYLOAD_SIZE = 1024 * 1024;

    private static final String CLIENT_ID = "X-Client-Id";
    private static final String TIMESTAMP = "X-Timestamp";
    private static final String NONCE = "X-Nonce";
    private static final String CONTENT_HASH = "X-Content-Hash";
    private static final String SIGNATURE = "X-Signature";

    private static final Pattern CLIENT_ID_PATTERN =
            Pattern.compile("[A-Za-z0-9._-]{1,64}");

    private static final Pattern TIMESTAMP_PATTERN =
            Pattern.compile("\\d{10}");

    private static final Pattern NONCE_PATTERN =
            Pattern.compile("[A-Za-z0-9._:-]{16,128}");

    private static final Pattern HASH_PATTERN =
            Pattern.compile("[a-fA-F0-9]{64}");

    @Override
    public int getOrder() {
        return -100;
    }

    @Override
    public Mono<Void> filter(
            ServerWebExchange exchange,
            GatewayFilterChain chain) {

        ServerHttpRequest request = exchange.getRequest();

        if (!properties.isEnabled()) {
            log.debug("Payload integrity security is disabled. Skipping filter.");
            return chain.filter(exchange);
        }

        String requestId = request.getId();
        String method = request.getMethod().name();
        String path = request.getURI().getRawPath();

        HttpHeaders headers = request.getHeaders();

        String clientId = headers.getFirst(CLIENT_ID);
        String timestamp = headers.getFirst(TIMESTAMP);
        String nonce = headers.getFirst(NONCE);
        String receivedHash = headers.getFirst(CONTENT_HASH);
        String signature = headers.getFirst(SIGNATURE);

        log.info("========== PAYLOAD SECURITY VALIDATION STARTED ==========");
        log.info("[{}] HTTP Method : {}", requestId, method);
        log.info("[{}] Request Path: {}", requestId, path);

        // STEP 1: Log received security headers
        log.info("[{}] Received Security Headers:", requestId);
        log.info("[{}] Client ID     : {}", requestId, clientId);
        log.info("[{}] Timestamp     : {}", requestId, timestamp);
        log.info("[{}] Nonce         : {}", requestId, maskValue(nonce));
        log.info("[{}] Content Hash  : {}", requestId, receivedHash);
        log.info("[{}] Signature     : {}", requestId, maskValue(signature));

        // STEP 2: Validate required headers
        if (!isValidHeaders(
                clientId,
                timestamp,
                nonce,
                receivedHash,
                signature)) {

            log.warn("[{}] Security header validation failed", requestId);

            return writeError(
                    exchange,
                    HttpStatus.BAD_REQUEST,
                    "Missing or invalid security headers",
                    "INVALID_SECURITY_HEADERS"
            );
        }

        log.info("[{}] Security headers validation successful", requestId);

        // STEP 3: Validate client
        String secret = properties.getClients().get(clientId);

        if (secret == null) {

            log.warn("[{}] Unknown client ID: {}", requestId, clientId);

            return writeError(
                    exchange,
                    HttpStatus.UNAUTHORIZED,
                    "Invalid client",
                    "INVALID_CLIENT"
            );
        }

        log.info("[{}] Client authentication successful", requestId);

        // STEP 4: Validate timestamp
        long currentTime = Instant.now().getEpochSecond();
        long requestTime = Long.parseLong(timestamp);
        long difference = Math.abs(currentTime - requestTime);

        log.info("[{}] Timestamp validation:", requestId);
        log.info("[{}] Current timestamp : {}", requestId, currentTime);
        log.info("[{}] Received timestamp: {}", requestId, requestTime);
        log.info("[{}] Time difference   : {} seconds", requestId, difference);
        log.info("[{}] Allowed tolerance : {} seconds",
                requestId, properties.getTimestampToleranceSeconds());

        if (difference > properties.getTimestampToleranceSeconds()) {

            log.warn("[{}] Timestamp validation failed", requestId);

            return writeError(
                    exchange,
                    HttpStatus.BAD_REQUEST,
                    "Request timestamp expired",
                    "INVALID_TIMESTAMP"
            );
        }

        log.info("[{}] Timestamp validation successful", requestId);

        // STEP 5: Read and validate request payload
        return DataBufferUtils.join(
                        request.getBody(),
                        MAX_PAYLOAD_SIZE
                )
                .defaultIfEmpty(exchange.getResponse()
                        .bufferFactory().wrap(new byte[0]))
                .flatMap(dataBuffer -> {

                    byte[] requestBody =
                            new byte[dataBuffer.readableByteCount()];

                    dataBuffer.read(requestBody);
                    DataBufferUtils.release(dataBuffer);

                    log.info("[{}] Request payload received. Size: {} bytes",
                            requestId, requestBody.length);

                    // Calculate SHA-256 hash
                    String calculatedHash =
                            HmacSignatureUtil.generatePayloadHash(requestBody);

//                    log.info("[{}] Payload hash validation:", requestId);
//                    log.info("[{}] Received hash  : {}", requestId, receivedHash);
//                    log.info("[{}] Calculated hash: {}", requestId, calculatedHash);

                    boolean hashMatches =
                            calculatedHash.equalsIgnoreCase(receivedHash);

                    log.info("[{}] Hash matches: {}", requestId, hashMatches);

                    if (!hashMatches) {

                        log.warn("[{}] Payload hash mismatch detected", requestId);

                        return writeError(
                                exchange,
                                HttpStatus.BAD_REQUEST,
                                "Request payload integrity validation failed",
                                "PAYLOAD_HASH_MISMATCH"
                        );
                    }

//                    log.info("[{}] Payload hash validation successful", requestId);

                    // STEP 6: Validate HMAC signature
                    String requestPath = request.getURI().getRawPath();

                    if (request.getURI().getRawQuery() != null) {
                        requestPath += "?" + request.getURI().getRawQuery();
                    }

//                    log.info("[{}] HMAC signature validation:", requestId);
//                    log.info("[{}] Signing method   : {}", requestId, method);
//                    log.info("[{}] Signing path     : {}", requestId, requestPath);
//                    log.info("[{}] Signing timestamp: {}", requestId, timestamp);
//                    log.info("[{}] Signing nonce    : {}", requestId, maskValue(nonce));
//                    log.info("[{}] Signing hash     : {}", requestId, calculatedHash);

                    String expectedSignature =
                            HmacSignatureUtil.generateSignature(
                                    method,
                                    requestPath,
                                    timestamp,
                                    nonce,
                                    calculatedHash,
                                    secret
                            );

                    boolean signatureValid =
                            HmacSignatureUtil.verifySignature(
                                    expectedSignature,
                                    signature
                            );

//                    log.info("[{}] HMAC signature valid: {}",
//                            requestId, signatureValid);

                    if (!signatureValid) {

                        log.warn("[{}] HMAC signature validation failed",
                                requestId);

                        return writeError(
                                exchange,
                                HttpStatus.UNAUTHORIZED,
                                "Invalid request signature",
                                "INVALID_SIGNATURE"
                        );
                    }

//                    log.info("[{}] HMAC signature validation successful",
//                            requestId);
//
//                    // STEP 7: Validate nonce using Redis
                    String redisKey =
                            "payload:nonce:" + clientId + ":" + nonce;
//
//                    log.info("[{}] Redis nonce validation:", requestId);
//                    log.info("[{}] Redis nonce key: {}", requestId,
//                            "payload:nonce:" + clientId + ":" + maskValue(nonce));
//                    log.info("[{}] Nonce TTL: {} seconds",
//                            requestId, properties.getNonceTtlSeconds());

                    return redisTemplate.opsForValue()
                            .setIfAbsent(
                                    redisKey,
                                    "USED",
                                    Duration.ofSeconds(
                                            properties.getNonceTtlSeconds()
                                    )
                            )
                            .onErrorMap(NonceStoreUnavailableException::new)
                            .flatMap(isNewNonce -> {

                                if (!Boolean.TRUE.equals(isNewNonce)) {

                                    log.warn(
                                            "[{}] Replay attack detected. Nonce already exists",
                                            requestId
                                    );

                                    return writeError(
                                            exchange,
                                            HttpStatus.CONFLICT,
                                            "Request nonce has already been used",
                                            "REPLAY_ATTACK_DETECTED"
                                    );
                                }

                                log.info(
                                        "[{}] Nonce accepted and stored in Redis",
                                        requestId
                                );

                                // STEP 8: Forward request to downstream service
                                log.info(
                                        "[{}] All payload security validations passed",
                                        requestId
                                );

                                log.info(
                                        "[{}] Forwarding request to downstream service",
                                        requestId
                                );

                                ServerHttpRequest decoratedRequest =
                                        decorateRequest(request, requestBody, exchange);

                                ServerWebExchange mutatedExchange =
                                        exchange.mutate()
                                                .request(decoratedRequest)
                                                .build();

                                log.info(
                                        "========== PAYLOAD SECURITY VALIDATION COMPLETED =========="
                                );

                                return chain.filter(mutatedExchange)
                                        .doOnSuccess(unused ->
                                                log.info(
                                                        "[{}] Downstream processing completed. HTTP Status: {}",
                                                        requestId,
                                                        exchange.getResponse().getStatusCode()
                                                )
                                        )
                                        .doOnError(error ->
                                                log.error(
                                                        "[{}] Downstream processing failed: {}",
                                                        requestId,
                                                        error.getMessage(),
                                                        error
                                                )
                                        );
                            })
                            .onErrorResume(
                                    NonceStoreUnavailableException.class,
                                    error -> {

                                        log.error(
                                                "[{}] Redis nonce validation unavailable",
                                                requestId,
                                                error
                                        );

                                        return writeError(
                                                exchange,
                                                HttpStatus.SERVICE_UNAVAILABLE,
                                                "Security validation service unavailable",
                                                "SECURITY_SERVICE_UNAVAILABLE"
                                        );
                                    }
                            );
                })
                .onErrorResume(
                        DataBufferLimitException.class,
                        error -> {

                            log.warn(
                                    "[{}] Request payload exceeds maximum allowed size",
                                    requestId
                            );

                            return writeError(
                                    exchange,
                                    HttpStatus.PAYLOAD_TOO_LARGE,
                                    "Request payload is too large",
                                    "PAYLOAD_TOO_LARGE"
                            );
                        }
                );
    }

    // Validate security headers
    private boolean isValidHeaders(
            String clientId,
            String timestamp,
            String nonce,
            String contentHash,
            String signature) {

        return clientId != null
                && CLIENT_ID_PATTERN.matcher(clientId).matches()

                && timestamp != null
                && TIMESTAMP_PATTERN.matcher(timestamp).matches()

                && nonce != null
                && NONCE_PATTERN.matcher(nonce).matches()

                && contentHash != null
                && HASH_PATTERN.matcher(contentHash).matches()

                && signature != null
                && HASH_PATTERN.matcher(signature).matches();
    }

    // Restore request body after reading it in the filter
    private ServerHttpRequest decorateRequest(
            ServerHttpRequest request,
            byte[] body,
            ServerWebExchange exchange) {

        HttpHeaders headers = new HttpHeaders();
        headers.putAll(request.getHeaders());

        headers.remove(HttpHeaders.TRANSFER_ENCODING);
        headers.setContentLength(body.length);

        return new ServerHttpRequestDecorator(request) {

            @Override
            public HttpHeaders getHeaders() {
                return headers;
            }

            @Override
            public Flux<DataBuffer> getBody() {
                return Flux.defer(() ->
                        body.length == 0
                                ? Flux.empty()
                                : Flux.just(
                                exchange.getResponse()
                                        .bufferFactory()
                                        .wrap(body)
                        )
                );
            }
        };
    }

    // Mask sensitive values in logs
    private String maskValue(String value) {

        if (value == null || value.isBlank()) {
            return "null";
        }

        if (value.length() <= 8) {
            return "********";
        }

        return value.substring(0, 4)
                + "********"
                + value.substring(value.length() - 4);
    }

    // Standard security error response
    private Mono<Void> writeError(
            ServerWebExchange exchange,
            HttpStatus status,
            String message,
            String errorCode) {

        exchange.getResponse().setStatusCode(status);

        exchange.getResponse()
                .getHeaders()
                .setContentType(MediaType.APPLICATION_JSON);

        try {

            byte[] responseBytes = objectMapper.writeValueAsBytes(
                    new SecurityErrorResponse(
                            false,
                            message,
                            errorCode
                    )
            );

            DataBuffer buffer =
                    exchange.getResponse()
                            .bufferFactory()
                            .wrap(responseBytes);

            return exchange.getResponse()
                    .writeWith(Mono.just(buffer));

        } catch (Exception exception) {

            log.error("Failed to serialize security error response", exception);

            return Mono.error(exception);
        }
    }

    // Redis exception wrapper
    private static class NonceStoreUnavailableException
            extends RuntimeException {

        public NonceStoreUnavailableException(Throwable cause) {
            super(cause);
        }
    }
}
