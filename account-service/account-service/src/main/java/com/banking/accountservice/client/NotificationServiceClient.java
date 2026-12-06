package com.banking.accountservice.client;

import com.banking.accountservice.dto.NotificationPreferenceResponse;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;

@FeignClient(
        name = "notification-service",
        url = "${services.notification.url}"
)
public interface NotificationServiceClient {

    @GetMapping("/api/v1/notifications/preferences")
    NotificationPreferenceResponse getPreferences(@RequestParam("email") String email);
}