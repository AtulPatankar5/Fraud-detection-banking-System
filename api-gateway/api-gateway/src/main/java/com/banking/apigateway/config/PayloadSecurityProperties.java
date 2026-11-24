package com.banking.apigateway.config;

import lombok.Data;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;

import java.util.HashMap;
import java.util.Map;

@Data
@Component
@ConfigurationProperties(prefix = "security.payload")
public class PayloadSecurityProperties {

    private boolean enabled = true;

    private long timestampToleranceSeconds = 300;

    private long nonceTtlSeconds = 600;

    private Map<String, String> clients = new HashMap<>();
}
