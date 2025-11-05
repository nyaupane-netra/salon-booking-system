package com.zosh.service.clients;

import com.zosh.payload.dto.BookingDTO;
import com.zosh.payload.request.CreateNotificationRequest;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;

@FeignClient("notification")
public interface NotificationFeignClient {

    @PostMapping("/api/notifications/booking-update")
    ResponseEntity<Void> sendBookingUpdate(@RequestBody BookingDTO booking);

    @PostMapping("/api/notifications/create")
    ResponseEntity<?> createNotification(@RequestBody CreateNotificationRequest notification);
}

