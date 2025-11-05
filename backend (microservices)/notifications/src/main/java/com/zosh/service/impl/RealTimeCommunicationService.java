package com.zosh.service.impl;

import com.zosh.modal.Notification;
import com.zosh.payload.dto.BookingDTO;
import com.zosh.payload.dto.NotificationDTO;
import lombok.RequiredArgsConstructor;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Controller;
import org.springframework.stereotype.Service;


@Controller
@RequiredArgsConstructor
public class RealTimeCommunicationService {


    private final SimpMessagingTemplate simpMessagingTemplate;



    public void sendNotification(NotificationDTO notification) {
        System.out.println("=== Sending notification via WebSocket ===");
        System.out.println("Notification: " + notification);
        System.out.println("User ID: " + notification.getUserId());
        System.out.println("Salon ID: " + notification.getSalonId());
        
        try {
            String userPath = "/notification/user/" + notification.getUserId();
            System.out.println("Sending to user path: " + userPath);
            simpMessagingTemplate.convertAndSend(userPath, notification);
            
            if (notification.getSalonId() != null) {
                String salonPath = "/notification/salon/" + notification.getSalonId();
                System.out.println("Sending to salon path: " + salonPath);
                simpMessagingTemplate.convertAndSend(salonPath, notification);
            }
            System.out.println("Notification sent successfully via WebSocket");
        } catch (Exception e) {
            System.err.println("Error sending notification via WebSocket: " + e.getMessage());
            e.printStackTrace();
        }
    }

    /**
     * Send real-time booking update to customer
     */
    public void sendBookingUpdateToCustomer(BookingDTO booking) {
        if (booking != null && booking.getCustomer() != null) {
            simpMessagingTemplate.convertAndSend(
                    "/booking/customer/" + booking.getCustomer().getId(),
                    booking
            );
        }
    }

    /**
     * Send real-time booking update to salon
     */
    public void sendBookingUpdateToSalon(BookingDTO booking) {
        if (booking != null && booking.getSalonId() != null) {
            simpMessagingTemplate.convertAndSend(
                    "/booking/salon/" + booking.getSalonId(),
                    booking
            );
        }
    }

    /**
     * Send booking update to both customer and salon
     */
    public void sendBookingUpdate(BookingDTO booking) {
        sendBookingUpdateToCustomer(booking);
        sendBookingUpdateToSalon(booking);
    }



}