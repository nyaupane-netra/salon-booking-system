package com.zosh.controller;

import com.razorpay.RazorpayException;
import com.stripe.Stripe;
import com.stripe.exception.StripeException;
import com.stripe.model.PaymentIntent;
import com.stripe.param.PaymentIntentCreateParams;
import com.zosh.domain.PaymentMethod;
import com.zosh.exception.UserException;
import com.zosh.modal.PaymentOrder;
import com.zosh.payload.dto.BookingDTO;
import com.zosh.payload.dto.UserDTO;
import com.zosh.payload.request.PaymentRequest;
import com.zosh.payload.response.PaymentLinkResponse;
import com.zosh.service.PaymentService;
import com.zosh.service.clients.BookingFeignClient;
import com.zosh.service.clients.UserFeignClient;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/payments")
@RequiredArgsConstructor
public class PaymentController {

    private final PaymentService paymentService;
    private final UserFeignClient userService;
    private final BookingFeignClient bookingFeignClient;
    
    @Value("${stripe.api.key}")
    private String stripeSecretKey;


    @PostMapping("/create")
    public ResponseEntity<PaymentLinkResponse> createPaymentLink(
            @RequestHeader("Authorization") String jwt,
            @RequestBody BookingDTO booking,
            @RequestParam PaymentMethod paymentMethod) throws UserException,
            RazorpayException, StripeException {

        System.out.println("------"+booking);

            UserDTO user = userService.getUserFromJwtToken(jwt).getBody();

            PaymentLinkResponse paymentLinkResponse = paymentService
                    .createOrder(user, booking, paymentMethod);

            return ResponseEntity.ok(paymentLinkResponse);
    }

    @GetMapping("/{paymentOrderId}")
    public ResponseEntity<PaymentOrder> getPaymentOrderById(
            @PathVariable Long paymentOrderId) {
        try {
            PaymentOrder paymentOrder = paymentService.getPaymentOrderById(paymentOrderId);
            return ResponseEntity.ok(paymentOrder);
        } catch (Exception e) {
            return ResponseEntity.notFound().build();
        }
    }

    @PatchMapping("/proceed")
    public ResponseEntity<Boolean> proceedPayment(
            @RequestParam String paymentId,
            @RequestParam String paymentLinkId) throws Exception {

            PaymentOrder paymentOrder = paymentService.
                    getPaymentOrderByPaymentId(paymentLinkId);
            Boolean success = paymentService.ProceedPaymentOrder(
                    paymentOrder,
                    paymentId, paymentLinkId);
            return ResponseEntity.ok(success);

    }
    
    @PostMapping("/create-intent")
    public ResponseEntity<?> createPaymentIntent(@Valid @RequestBody PaymentRequest request) {
        try {
            System.out.println("=== Payment Intent Request ===");
            System.out.println("Request received: " + request);
            System.out.println("Amount: " + request.getAmount());
            System.out.println("Amount type: " + (request.getAmount() != null ? request.getAmount().getClass().getName() : "null"));
            
            if (request.getAmount() == null) {
                System.err.println("Amount is null!");
                Map<String, String> errorResponse = new HashMap<>();
                errorResponse.put("error", "Amount is required");
                return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(errorResponse);
            }
            
            if (request.getAmount() <= 0) {
                System.err.println("Amount is not positive: " + request.getAmount());
                Map<String, String> errorResponse = new HashMap<>();
                errorResponse.put("error", "Amount must be a positive number");
                return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(errorResponse);
            }
            
            // Stripe minimum amount is $0.50 USD = 50 cents
            if (request.getAmount() < 50) {
                System.err.println("Amount is below Stripe minimum: " + request.getAmount() + " cents (minimum is 50 cents = $0.50)");
                Map<String, String> errorResponse = new HashMap<>();
                errorResponse.put("error", "Amount must be at least $0.50 USD (50 cents). Current amount: $" + (request.getAmount() / 100.0) + " USD");
                return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(errorResponse);
            }
            
            // Validate Stripe API key
            if (stripeSecretKey == null || stripeSecretKey.isEmpty() || stripeSecretKey.contains("YOUR_STRIPE") || stripeSecretKey.contains("YOUR_STR")) {
                System.err.println("Invalid Stripe API key configured!");
                Map<String, String> errorResponse = new HashMap<>();
                errorResponse.put("error", "Stripe API key is not configured. Please set stripe.api.key in application.yml");
                return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(errorResponse);
            }
            
            System.out.println("Using Stripe API key: " + stripeSecretKey.substring(0, Math.min(20, stripeSecretKey.length())) + "...");
            Stripe.apiKey = stripeSecretKey;
            
            // Create PaymentIntent with card payment method type
            PaymentIntentCreateParams params = PaymentIntentCreateParams.builder()
                    .setAmount(request.getAmount())
                    .setCurrency("usd")
                    .addPaymentMethodType("card")
                    .build();
            
            PaymentIntent intent = PaymentIntent.create(params);
            
            Map<String, String> response = new HashMap<>();
            response.put("clientSecret", intent.getClientSecret());
            
            return ResponseEntity.ok(response);
        } catch (StripeException e) {
            System.err.println("Stripe error: " + e.getMessage());
            Map<String, String> errorResponse = new HashMap<>();
            errorResponse.put("error", e.getMessage());
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(errorResponse);
        } catch (Exception e) {
            System.err.println("Error creating payment intent: " + e.getMessage());
            e.printStackTrace();
            Map<String, String> errorResponse = new HashMap<>();
            errorResponse.put("error", "Failed to create payment intent: " + e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(errorResponse);
        }
    }
    
    @PostMapping("/save-stripe-payment")
    public ResponseEntity<?> saveStripePayment(
            @RequestHeader("Authorization") String jwt,
            @RequestBody Map<String, Object> request) {
        try {
            System.out.println("=== Save Stripe Payment ===");
            System.out.println("Request body: " + request);
            
            // Get bookingId with null check
            Object bookingIdObj = request.get("bookingId");
            if (bookingIdObj == null) {
                throw new Exception("bookingId is required");
            }
            Long bookingId = Long.parseLong(bookingIdObj.toString());
            
            // Get paymentIntentId with null check
            Object paymentIntentIdObj = request.get("paymentIntentId");
            if (paymentIntentIdObj == null) {
                throw new Exception("paymentIntentId is required");
            }
            String paymentIntentId = paymentIntentIdObj.toString();
            
            // Get amount with null check
            Object amountObj = request.get("amount");
            if (amountObj == null) {
                throw new Exception("amount is required");
            }
            Long amount = Long.parseLong(amountObj.toString());
            
            // Get cardLast4 (optional)
            String cardLast4 = null;
            Object cardLast4Obj = request.get("cardLast4");
            if (cardLast4Obj != null) {
                cardLast4 = cardLast4Obj.toString();
            }
            
            // Get salonId (optional - will try to get from existing order or booking)
            Long salonId = null;
            Object salonIdObj = request.get("salonId");
            if (salonIdObj != null) {
                try {
                    salonId = Long.parseLong(salonIdObj.toString());
                } catch (Exception e) {
                    System.err.println("Failed to parse salonId: " + e.getMessage());
                }
            }
            
            System.out.println("Booking ID: " + bookingId);
            System.out.println("PaymentIntent ID: " + paymentIntentId);
            System.out.println("Amount received: " + amount);
            System.out.println("Amount in dollars: " + (amount / 100.0));
            System.out.println("Card Last4: " + cardLast4);
            System.out.println("Salon ID: " + salonId);
            
            // Ensure amount is in cents (if less than 100, it's likely in dollars)
            if (amount < 100) {
                System.out.println("WARNING: Amount is less than 100, treating as dollars and converting to cents");
                amount = amount * 100;
                System.out.println("Converted amount (cents): " + amount);
            }
            
            UserDTO user = userService.getUserFromJwtToken(jwt).getBody();
            
            // If salonId is not provided, try to get it from existing payment order or booking
            if (salonId == null) {
                System.out.println("SalonId not provided, attempting to retrieve from existing payment order or booking");
                try {
                    PaymentOrder existingOrder = paymentService.getPaymentOrderByBookingId(bookingId);
                    if (existingOrder != null && existingOrder.getSalonId() != null) {
                        salonId = existingOrder.getSalonId();
                        System.out.println("Retrieved salonId from existing PaymentOrder: " + salonId);
                    }
                } catch (Exception e) {
                    System.err.println("Could not retrieve salonId from existing order: " + e.getMessage());
                }
                
                // If still null, try to get from booking
                if (salonId == null) {
                    try {
                        BookingDTO booking = bookingFeignClient.getBookingById(bookingId).getBody();
                        if (booking != null && booking.getSalonId() != null) {
                            salonId = booking.getSalonId();
                            System.out.println("Retrieved salonId from Booking: " + salonId);
                        }
                    } catch (Exception e) {
                        System.err.println("Could not retrieve salonId from booking: " + e.getMessage());
                    }
                }
            }
            
            // If still null, throw error
            if (salonId == null) {
                throw new Exception("salonId is required but not provided and could not be retrieved from existing order or booking");
            }
            
            PaymentOrder paymentOrder = paymentService.saveStripePaymentOrder(
                    bookingId, paymentIntentId, amount, user.getId(), salonId, cardLast4);
            
            System.out.println("Saved PaymentOrder - ID: " + paymentOrder.getId() + ", Amount: " + paymentOrder.getAmount() + ", Amount (dollars): " + (paymentOrder.getAmount() / 100.0));
            
            return ResponseEntity.ok(paymentOrder);
        } catch (Exception e) {
            System.err.println("Error saving Stripe payment: " + e.getMessage());
            e.printStackTrace();
            Map<String, String> errorResponse = new HashMap<>();
            errorResponse.put("error", "Failed to save payment: " + e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(errorResponse);
        }
    }
    
    @PostMapping("/refund/{bookingId}")
    public ResponseEntity<?> refundPayment(@PathVariable Long bookingId) {
        try {
            PaymentOrder refundedOrder = paymentService.refundPayment(bookingId);
            Map<String, Object> response = new HashMap<>();
            response.put("message", "Refund processed successfully");
            response.put("paymentOrder", refundedOrder);
            return ResponseEntity.ok(response);
        } catch (StripeException e) {
            System.err.println("Stripe refund error: " + e.getMessage());
            Map<String, String> errorResponse = new HashMap<>();
            errorResponse.put("error", "Refund failed: " + e.getMessage());
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(errorResponse);
        } catch (Exception e) {
            System.err.println("Error processing refund: " + e.getMessage());
            e.printStackTrace();
            Map<String, String> errorResponse = new HashMap<>();
            errorResponse.put("error", "Failed to process refund: " + e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(errorResponse);
        }
    }
    
    @GetMapping("/receipt/{bookingId}")
    public ResponseEntity<?> getReceipt(@PathVariable Long bookingId) {
        try {
            PaymentOrder paymentOrder = paymentService.getPaymentOrderByBookingId(bookingId);
            return ResponseEntity.ok(paymentOrder);
        } catch (Exception e) {
            System.err.println("Error fetching receipt: " + e.getMessage());
            Map<String, String> errorResponse = new HashMap<>();
            errorResponse.put("error", "Receipt not found: " + e.getMessage());
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(errorResponse);
        }
    }


}
