package com.banking.notificationservice.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class NotificationPreferenceResponse {

    private String email;
    private boolean emailEnabled;
    private boolean smsEnabled;
    private boolean transactionAlerts;
    private boolean fraudAlerts;
}