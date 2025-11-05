package com.zosh.service.impl;

import com.zosh.mapper.NotificationMapper;
import com.zosh.modal.Notification;
import com.zosh.payload.dto.BookingDTO;
import com.zosh.payload.dto.NotificationDTO;
import com.zosh.repository.NotificationRepository;
import com.zosh.service.NotificationService;
import com.zosh.service.client.BookingFeignClient;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
@RequiredArgsConstructor
public class NotificationServiceImpl implements NotificationService {

    private final NotificationRepository notificationRepository;
    private final NotificationMapper notificationMapper;
    private final BookingFeignClient bookingFeignClient;
    private final RealTimeCommunicationService realTimeCommunicationService;



    @Override
    public NotificationDTO createNotification(Notification notification) {
        System.out.println("=== NotificationServiceImpl.createNotification ===");
        System.out.println("Saving notification: " + notification);
        
        Notification savedNotification = notificationRepository.save(notification);
        System.out.println("Notification saved with ID: " + savedNotification.getId());
        
        BookingDTO bookingDTO = null;
        try {
            bookingDTO = bookingFeignClient.getBookingById(savedNotification.getBookingId()).getBody();
            System.out.println("Fetched booking: " + bookingDTO);
        } catch (Exception e) {
            System.err.println("Failed to fetch booking: " + e.getMessage());
            // Continue without booking details
        }

        NotificationDTO notificationDTO = notificationMapper.toDTO(
                savedNotification,
                bookingDTO
        );
        System.out.println("Sending notification via WebSocket: " + notificationDTO);
        realTimeCommunicationService.sendNotification(notificationDTO);
        System.out.println("Notification sent successfully");
        return notificationDTO;
    }

    @Override
    public List<Notification> getAllNotificationsByUserId(Long userId) {
        return notificationRepository.findByUserId(userId);
    }

    @Override
    public List<Notification> getAllNotificationsBySalonId(Long salonId) {
        return notificationRepository.findBySalonId(salonId);
    }

    @Override
    public Notification markNotificationAsRead(Long notificationId) throws Exception {
        return notificationRepository.findById(notificationId).map(notification -> {
            notification.setIsRead(true);
            return notificationRepository.save(notification);
        }).orElseThrow(() -> new Exception("Notification not found"));
    }

    @Override
    public void deleteNotification(Long notificationId) {
        if (notificationRepository.existsById(notificationId)) {
            notificationRepository.deleteById(notificationId);
        } else {
            throw new RuntimeException("Notification not found");
        }
    }

    @Override
    public List<Notification> getAllNotifications() {
        return notificationRepository.findAll();
    }

    @Override
    public void sendBookingUpdate(BookingDTO booking) {
        realTimeCommunicationService.sendBookingUpdate(booking);
    }
}
