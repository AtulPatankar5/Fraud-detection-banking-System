package com.banking.notificationservice.controller;

import com.banking.notificationservice.dto.NotificationPreferenceResponse;
import com.banking.notificationservice.service.NotificationPreferenceService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/notifications/preferences")
@RequiredArgsConstructor
public class NotificationPreferenceController {

    private final NotificationPreferenceService preferenceService;

    @GetMapping
    public ResponseEntity<NotificationPreferenceResponse> getPreferences(
            @RequestParam String email) {

        return ResponseEntity.ok(
                preferenceService.getPreferences(email)
        );
    }
}