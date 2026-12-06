package com.banking.notificationservice.service;

import com.banking.notificationservice.dto.NotificationPreferenceResponse;
import org.springframework.stereotype.Service;

@Service
public class NotificationPreferenceService {

    public NotificationPreferenceResponse getPreferences(String email) {

        return NotificationPreferenceResponse.builder()
                .email(email)
                .emailEnabled(true)
                .smsEnabled(false)
                .transactionAlerts(true)
                .fraudAlerts(true)
                .build();
    }
}