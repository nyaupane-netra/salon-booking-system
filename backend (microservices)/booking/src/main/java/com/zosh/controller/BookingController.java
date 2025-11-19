package com.zosh.controller;

import com.zosh.domain.BookingStatus;
import com.zosh.domain.PaymentMethod;
import com.zosh.exception.UserException;
import com.zosh.mapper.BookingMapper;
import com.zosh.modal.*;
import com.zosh.payload.dto.*;
import com.zosh.payload.request.BookingRequest;
import com.zosh.payload.response.PaymentLinkResponse;
import com.zosh.service.*;
import com.zosh.service.clients.NotificationFeignClient;
import com.zosh.service.clients.PaymentFeignClient;
import com.zosh.service.clients.SalonFeignClient;
import com.zosh.service.clients.ServiceOfferingFeignClient;
import com.zosh.service.clients.UserFeignClient;
import com.zosh.payload.request.CreateNotificationRequest;
import jakarta.ws.rs.Path;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/bookings")
@RequiredArgsConstructor
public class BookingController {

    private final BookingService bookingService;
    private final UserFeignClient userService;
    private final SalonFeignClient salonService;
    private final ServiceOfferingFeignClient serviceOfferingService;
    private final PaymentFeignClient paymentService;
    private final UserFeignClient userFeignClient;
    private final NotificationFeignClient notificationFeignClient;


    @PostMapping
    public ResponseEntity<PaymentLinkResponse> createBooking(
            @RequestHeader("Authorization") String jwt,
            @RequestParam Long salonId,
            @RequestParam PaymentMethod paymentMethod,
            @RequestBody BookingRequest bookingRequest) throws Exception {


        UserDTO user = userService.getUserFromJwtToken(jwt).getBody();

        SalonDTO salon = salonService.getSalonById(salonId).getBody();

        if(salon.getId()==null){
            throw new Exception("Salon not found");
        }

        Set<ServiceOfferingDTO> services = serviceOfferingService
                .getServicesByIds(bookingRequest.getServiceIds()).getBody();


        Booking createdBooking = bookingService.createBooking(
                bookingRequest,
                user,
                salon,
                services
        );
        
        // Create notifications for new booking (for both customer and salon owner)
        try {
            System.out.println("=== Creating notifications for new booking ===");
            System.out.println("Booking ID: " + createdBooking.getId());
            System.out.println("Customer ID: " + user.getId());
            System.out.println("Salon Owner ID: " + salon.getOwnerId());
            System.out.println("Salon ID: " + salon.getId());
            
            // Notification for customer
            CreateNotificationRequest customerNotification = new CreateNotificationRequest();
            customerNotification.setBookingId(createdBooking.getId());
            customerNotification.setUserId(user.getId()); // Customer ID
            customerNotification.setSalonId(salon.getId());
            customerNotification.setType("NEW_BOOKING");
            customerNotification.setIsRead(false);
            customerNotification.setCreatedAt(java.time.LocalDateTime.now());
            customerNotification.setDescription("Your booking has been created successfully! Booking ID: " + createdBooking.getId());
            
            System.out.println("Sending customer notification request: " + customerNotification);
            ResponseEntity<?> customerResponse = notificationFeignClient.createNotification(customerNotification);
            System.out.println("Customer notification created successfully: " + customerResponse.getBody());
            
            // Notification for salon owner
            CreateNotificationRequest salonNotification = new CreateNotificationRequest();
            salonNotification.setBookingId(createdBooking.getId());
            salonNotification.setUserId(salon.getOwnerId()); // Salon owner ID
            salonNotification.setSalonId(salon.getId());
            salonNotification.setType("NEW_BOOKING");
            salonNotification.setIsRead(false);
            salonNotification.setCreatedAt(java.time.LocalDateTime.now());
            salonNotification.setDescription("New booking received from " + user.getFullName());
            
            System.out.println("Sending salon notification request: " + salonNotification);
            ResponseEntity<?> salonResponse = notificationFeignClient.createNotification(salonNotification);
            System.out.println("Salon notification created successfully: " + salonResponse.getBody());
        } catch (Exception e) {
            System.err.println("=== ERROR: Failed to create booking notification ===");
            System.err.println("Error message: " + e.getMessage());
            System.err.println("Error class: " + e.getClass().getName());
            e.printStackTrace();
            // Don't fail the booking creation if notification fails
        }
        
        PaymentLinkResponse res=paymentService.createPaymentLink(
                jwt,
                createdBooking,
                paymentMethod
        ).getBody();


        return new ResponseEntity<>(res, HttpStatus.CREATED);

    }

    /**
     * Get all bookings for a customer
     */
    @GetMapping("/customer")
    public ResponseEntity<Set<BookingDTO>> getBookingsByCustomer(
            @RequestHeader("Authorization") String jwt)
            throws UserException {

            UserDTO user = userService.getUserFromJwtToken(jwt).getBody();

            List<Booking> bookings = bookingService.getBookingsByCustomer(user.getId());

        return ResponseEntity.ok(getBookingDTOs(bookings));

    }

    /**
     * Get all bookings for a salon
     */
    @GetMapping("/report")
    public ResponseEntity<SalonReport> getSalonReport(
            @RequestHeader("Authorization") String jwt
    ) throws Exception {

        UserDTO user = userService.getUserFromJwtToken(jwt).getBody();

        SalonDTO salon = salonService.getSalonByOwner(jwt).getBody();

        SalonReport report = bookingService.getSalonReport(salon.getId());


        return ResponseEntity.ok(report);

    }

    @GetMapping("/salon")
    public ResponseEntity<Set<BookingDTO>> getBookingsBySalon (

            @RequestHeader("Authorization") String jwt
    ) throws Exception {

        UserDTO user = userService.getUserFromJwtToken(jwt).getBody();

        SalonDTO salon = salonService.getSalonByOwner(jwt).getBody();

        List<Booking> bookings = bookingService.getBookingsBySalon(salon.getId());


        return ResponseEntity.ok(getBookingDTOs(bookings));


    }



    private Set<BookingDTO> getBookingDTOs(List<Booking> bookings) {

        return bookings.stream()
                .map(booking -> {
                    UserDTO user;
                    Set<ServiceOfferingDTO> offeringDTOS=serviceOfferingService
                            .getServicesByIds(booking.getServiceIds()).getBody();

                    SalonDTO salonDTO;
                    try {
                        salonDTO=salonService.getSalonById(
                                booking.getSalonId()
                        ).getBody();
                        user= userFeignClient.getUserById(booking.getCustomerId()).getBody();
                    } catch (Exception e) {
                        throw new RuntimeException(e);
                    }

                    return BookingMapper.toDTO(
                            booking,
                            offeringDTOS,
                            salonDTO,user
                    );
                })
                .collect(Collectors.toSet());
    }

    /**
     * Get a booking by its ID
     */
    @GetMapping("/{bookingId}")
    public ResponseEntity<BookingDTO> getBookingById(@PathVariable Long bookingId) {
        Booking booking = bookingService.getBookingById(bookingId);
        Set<ServiceOfferingDTO> offeringDTOS=serviceOfferingService
                .getServicesByIds(booking.getServiceIds()).getBody();

        BookingDTO bookingDTO=BookingMapper.toDTO(booking,
                offeringDTOS,null,null);

            return ResponseEntity.ok(bookingDTO);


    }

    /**
     * Update the status of a booking
     */
    @PutMapping("/{bookingId}/status")
    public ResponseEntity<BookingDTO> updateBookingStatus(
            @PathVariable Long bookingId,
            @RequestParam BookingStatus status) throws Exception {



        Booking updatedBooking = bookingService.updateBookingStatus(bookingId, status);

        // If booking is being cancelled, process refund
        if (status == BookingStatus.CANCELLED) {
            try {
                ResponseEntity<?> refundResponse = paymentService.refundPayment(bookingId);
                System.out.println("Refund processed for booking " + bookingId + ": " + refundResponse.getBody());
            } catch (Exception e) {
                // Log error but don't fail the booking cancellation
                System.err.println("Failed to process refund for booking " + bookingId + ": " + e.getMessage());
                e.printStackTrace();
            }
        }

        Set<ServiceOfferingDTO> offeringDTOS=serviceOfferingService
                .getServicesByIds(updatedBooking.getServiceIds()).getBody();

        SalonDTO salonDTO;
        try {
            salonDTO=salonService.getSalonById(
                    updatedBooking.getSalonId()
            ).getBody();
        } catch (Exception e) {
            throw new RuntimeException(e);
        }

        BookingDTO bookingDTO=BookingMapper.toDTO(updatedBooking,
                offeringDTOS,
                salonDTO,null);

        // Send real-time WebSocket update
        try {
            UserDTO customer = userFeignClient.getUserById(updatedBooking.getCustomerId()).getBody();
            bookingDTO.setCustomer(customer);
            bookingDTO.setSalon(salonDTO);
            notificationFeignClient.sendBookingUpdate(bookingDTO);
            
            // Create notification for booking status update
            createNotificationForBookingUpdate(updatedBooking, status, customer, salonDTO);
        } catch (Exception e) {
            // Log error but don't fail the request
            System.err.println("Failed to send WebSocket booking update: " + e.getMessage());
        }

        return new ResponseEntity<>(bookingDTO, HttpStatus.OK);

    }

    @GetMapping("/slots/salon/{salonId}/date/{date}")
    public ResponseEntity<List<BookedSlotsDTO>> getBookedSlots (
            @PathVariable Long salonId,
            @PathVariable LocalDate date,
            @RequestHeader("Authorization") String jwt
    ) throws Exception {

        List<Booking> bookings = bookingService.getBookingsByDate(date,salonId);

        List<BookedSlotsDTO> slotsDTOS = bookings.stream()
                .map(booking -> {
                    BookedSlotsDTO slotDto = new BookedSlotsDTO();

                    slotDto.setStartTime(booking.getStartTime());
                    slotDto.setEndTime(booking.getEndTime());


                    return slotDto;
                })
                .toList();


        return ResponseEntity.ok(slotsDTOS);


    }

    /**
     * Helper method to create notifications for booking updates
     */
    private void createNotificationForBookingUpdate(Booking booking, BookingStatus status, 
                                                   UserDTO customer, SalonDTO salon) {
        try {
            System.out.println("=== Creating notifications for booking update ===");
            System.out.println("Booking ID: " + booking.getId());
            System.out.println("Status: " + status);
            System.out.println("Customer ID: " + booking.getCustomerId());
            System.out.println("Salon Owner ID: " + salon.getOwnerId());
            
            // Create notification for customer
            CreateNotificationRequest customerNotification = new CreateNotificationRequest();
            customerNotification.setBookingId(booking.getId());
            customerNotification.setUserId(booking.getCustomerId());
            customerNotification.setSalonId(booking.getSalonId());
            customerNotification.setType("BOOKING_STATUS_UPDATE");
            customerNotification.setIsRead(false);
            customerNotification.setCreatedAt(java.time.LocalDateTime.now());
            
            // Set description based on status
            String description;
            switch (status) {
                case CONFIRMED:
                    description = "Your booking has been confirmed";
                    break;
                case CANCELLED:
                    description = "Your booking has been cancelled";
                    break;
                case PENDING:
                    description = "Your booking is pending confirmation";
                    break;
                default:
                    description = "Your booking status has been updated";
                    break;
            }
            customerNotification.setDescription(description);
            
            System.out.println("Sending customer notification: " + customerNotification);
            ResponseEntity<?> customerResponse = notificationFeignClient.createNotification(customerNotification);
            System.out.println("Customer notification created: " + customerResponse.getBody());
            
            // Create notification for salon owner
            CreateNotificationRequest salonNotification = new CreateNotificationRequest();
            salonNotification.setBookingId(booking.getId());
            salonNotification.setUserId(salon.getOwnerId()); // Salon owner ID
            salonNotification.setSalonId(booking.getSalonId());
            salonNotification.setType("BOOKING_STATUS_UPDATE");
            salonNotification.setIsRead(false);
            salonNotification.setCreatedAt(java.time.LocalDateTime.now());
            salonNotification.setDescription("Booking #" + booking.getId() + " status updated to " + status);
            
            System.out.println("Sending salon notification: " + salonNotification);
            ResponseEntity<?> salonResponse = notificationFeignClient.createNotification(salonNotification);
            System.out.println("Salon notification created: " + salonResponse.getBody());
            
        } catch (Exception e) {
            System.err.println("=== ERROR: Failed to create notification ===");
            System.err.println("Error message: " + e.getMessage());
            System.err.println("Error class: " + e.getClass().getName());
            e.printStackTrace();
        }
    }
}
