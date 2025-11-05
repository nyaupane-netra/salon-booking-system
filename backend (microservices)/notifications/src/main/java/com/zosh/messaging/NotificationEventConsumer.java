package com.zosh.messaging;

import com.zosh.modal.Notification;
import com.zosh.payload.dto.BookingDTO;
import com.zosh.payload.dto.NotificationDTO;
import com.zosh.service.NotificationService;
import lombok.RequiredArgsConstructor;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class NotificationEventConsumer {

    private final NotificationService notificationService;

    @RabbitListener(queues = "notification-queue")
    public void sentBookingUpdateEvent(NotificationDTO notificationDTO){
        System.out.println("=== Received notification from RabbitMQ ===");
        System.out.println("NotificationDTO: " + notificationDTO);
        
        try {
            // Convert NotificationDTO to Notification entity
            Notification notification = new Notification();
            notification.setType(notificationDTO.getType());
            notification.setIsRead(notificationDTO.getIsRead() != null ? notificationDTO.getIsRead() : false);
            notification.setDescription(notificationDTO.getDescription());
            notification.setUserId(notificationDTO.getUserId());
            notification.setBookingId(notificationDTO.getBookingId());
            notification.setSalonId(notificationDTO.getSalonId());
            // NotificationDTO doesn't have createdAt field, so use current time
            notification.setCreatedAt(java.time.LocalDateTime.now());
            
            System.out.println("Converting to Notification entity and creating...");
            notificationService.createNotification(notification);
            System.out.println("Notification created successfully from RabbitMQ");
        } catch (Exception e) {
            System.err.println("=== ERROR processing notification from RabbitMQ ===");
            System.err.println("Error: " + e.getMessage());
            e.printStackTrace();
        }
    }

}
