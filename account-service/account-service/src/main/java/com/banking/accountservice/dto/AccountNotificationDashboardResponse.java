package com.banking.accountservice.dto;

import lombok.*;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AccountNotificationDashboardResponse {

    private AccountResponse account;
    private NotificationPreferenceResponse notificationPreferences;
}