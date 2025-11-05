package com.zosh.payload.request;

import lombok.Data;
import java.time.LocalDateTime;

@Data
public class CreateNotificationRequest {
    private String type;
    private Boolean isRead = false;
    private String description;
    private Long userId;
    private Long bookingId;
    private Long salonId;
    private LocalDateTime createdAt;
}

