package com.banking.accountservice.dto;

import lombok.*;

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