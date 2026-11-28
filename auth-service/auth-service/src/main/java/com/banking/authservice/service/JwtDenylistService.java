
package com.banking.authservice.service;

import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Service;

import java.time.Duration;

@Service
public class JwtDenylistService {

    private static final String KEY_PREFIX = "jwt:denylist:";

    private final StringRedisTemplate redisTemplate;

    public JwtDenylistService(
            StringRedisTemplate redisTemplate) {
        this.redisTemplate = redisTemplate;
    }

    public void revokeToken(String jwtId, Duration ttl) {

        if (ttl == null || ttl.isZero() || ttl.isNegative()) {
            return;
        }

        redisTemplate.opsForValue().set(
                KEY_PREFIX + jwtId,
                "revoked",
                ttl
        );
    }

    public boolean isTokenRevoked(String jwtId) {

        if (jwtId == null || jwtId.isBlank()) {
            return false;
        }

        return Boolean.TRUE.equals(
                redisTemplate.hasKey(KEY_PREFIX + jwtId)
        );
    }
}
