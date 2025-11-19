package com.zosh.service.impl;

import com.razorpay.Payment;
import com.razorpay.PaymentLink;
import com.razorpay.RazorpayClient;
import com.razorpay.RazorpayException;
import com.stripe.Stripe;
import com.stripe.exception.StripeException;
import com.stripe.model.Charge;
import com.stripe.model.ChargeCollection;
import com.stripe.model.PaymentIntent;
import com.stripe.model.Refund;
import com.stripe.param.ChargeListParams;
import com.stripe.param.PaymentIntentRetrieveParams;
import com.stripe.param.RefundCreateParams;
import com.stripe.model.checkout.Session;
import com.stripe.param.checkout.SessionCreateParams;
import com.zosh.domain.PaymentMethod;
import com.zosh.domain.PaymentOrderStatus;
import com.zosh.exception.UserException;
import com.zosh.messaging.BookingEventProducer;
import com.zosh.modal.PaymentOrder;
import com.zosh.payload.dto.BookingDTO;
import com.zosh.payload.dto.UserDTO;
import com.zosh.payload.response.PaymentLinkResponse;
import com.zosh.repository.PaymentOrderRepository;
import com.zosh.service.PaymentService;
import lombok.RequiredArgsConstructor;
import org.json.JSONObject;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.util.Optional;

@Service
@RequiredArgsConstructor
public class PaymentServiceImpl implements PaymentService {


    @Value("${stripe.api.key}")
    private String stripeSecretKey;

    @Value("${razorpay.api.key}")
    private String apiKey;

    @Value("${razorpay.api.secret}")
    private String apiSecret;


    private final PaymentOrderRepository paymentOrderRepository;
    private final BookingEventProducer bookingEventProducer;





    @Override
    public PaymentLinkResponse createOrder(
            UserDTO user,

            BookingDTO booking,

            PaymentMethod paymentMethod) throws RazorpayException, UserException, StripeException {

        Long amount= (long) booking.getTotalPrice();

        PaymentOrder order=new PaymentOrder();
        order.setUserId(user.getId());
        order.setAmount(amount);
        order.setBookingId(booking.getId());
        order.setSalonId(booking.getSalonId());
        order.setPaymentMethod(paymentMethod);
        PaymentOrder paymentOrder=paymentOrderRepository.save(order);

        PaymentLinkResponse res=new PaymentLinkResponse();
        if(paymentMethod.equals(PaymentMethod.RAZORPAY)){
            PaymentLink payment=createRazorpayPaymentLink(user,
                    paymentOrder.getAmount(),
                    paymentOrder.getId());
            String paymentUrl=payment.get("short_url");
            String paymentUrlId=payment.get("id");


            res.setPayment_link_url(paymentUrl);
            paymentOrder.setPaymentLinkId(paymentUrlId);
            paymentOrderRepository.save(paymentOrder);
        }
        else{
            String paymentUrl=createStripePaymentLink(user,
                    paymentOrder.getAmount(),
                    paymentOrder.getId());

            res.setPayment_link_url(paymentUrl);
        }


        return res;
    }

    @Override
    public PaymentOrder getPaymentOrderById(Long id) throws Exception {
        Optional<PaymentOrder> optionalPaymentOrder=paymentOrderRepository.findById(id);
        if(optionalPaymentOrder.isEmpty()){
            throw new Exception("payment order not found with id "+id);
        }
        return optionalPaymentOrder.get();
    }

    @Override
    public PaymentOrder getPaymentOrderByPaymentId(String paymentLinkId) throws Exception {
        PaymentOrder paymentOrder = paymentOrderRepository
                .findByPaymentLinkId(paymentLinkId);

        if(paymentOrder==null){
            throw new Exception("payment order not found with id "+paymentLinkId);
        }
        return paymentOrder;
    }

    @Override
    public Boolean ProceedPaymentOrder(PaymentOrder paymentOrder,
                                       String paymentId,
                                       String paymentLinkId) throws RazorpayException {

        if(paymentOrder.getStatus().equals(PaymentOrderStatus.PENDING)){

            if(paymentOrder.getPaymentMethod().equals(PaymentMethod.RAZORPAY)){

                RazorpayClient razorpay = new RazorpayClient(apiKey, apiSecret);
                Payment payment = razorpay.payments.fetch(paymentId);

                String status = payment.get("status");

                if(status.equals("captured")){
                    // Notification removed - notifications are now sent immediately after booking creation
                    // No need to send duplicate notifications on payment completion
                    
                    bookingEventProducer.sentBookingUpdateEvent(paymentOrder);

                    paymentOrder.setStatus(PaymentOrderStatus.SUCCESS);
                    paymentOrderRepository.save(paymentOrder);

                    return true;
                }
                paymentOrder.setStatus(PaymentOrderStatus.FAILED);
                paymentOrderRepository.save(paymentOrder);
                return false;
            }
            else {

                paymentOrder.setStatus(PaymentOrderStatus.SUCCESS);
                paymentOrderRepository.save(paymentOrder);

                return true;
            }

        }

        return false;
    }

    @Override
    public PaymentLink createRazorpayPaymentLink(UserDTO user,
                                                 Long Amount,
                                                 Long orderId
    )
            throws RazorpayException {

        Long amount = Amount * 100;


        try {
            // Instantiate a Razorpay client with your key ID and secret
            RazorpayClient razorpay = new RazorpayClient(apiKey, apiSecret);

            JSONObject paymentLinkRequest = new JSONObject();
            paymentLinkRequest.put("amount",amount);
            paymentLinkRequest.put("currency","INR");

            // Create a JSON object with the customer details
            JSONObject customer = new JSONObject();
            customer.put("name",user.getFullName());

            customer.put("email",user.getEmail());
            paymentLinkRequest.put("customer",customer);

            // Create a JSON object with the notification settings
            JSONObject notify = new JSONObject();
            notify.put("email",true);
            paymentLinkRequest.put("notify",notify);

            // Set the reminder settings
            paymentLinkRequest.put("reminder_enable",true);

            // Set the callback URL and method
            paymentLinkRequest.put("callback_url","http://localhost:3000/payment-success/"+orderId);
            paymentLinkRequest.put("callback_method","get");

            PaymentLink payment = razorpay.paymentLink.create(paymentLinkRequest);

            return payment;

        } catch (RazorpayException e) {

            System.out.println("Error creating payment link: " + e.getMessage());
            throw new RazorpayException(e.getMessage());
        }
    }

    @Override
    public String createStripePaymentLink(UserDTO user,
                                          Long amount,
                                          Long orderId) throws StripeException {
        Stripe.apiKey = stripeSecretKey;

        SessionCreateParams params = SessionCreateParams.builder()
                .addPaymentMethodType(SessionCreateParams.PaymentMethodType.CARD)
                .setMode(SessionCreateParams.Mode.PAYMENT)
                .setSuccessUrl("http://localhost:3000/payment-success/"+orderId)
                .setCancelUrl("http://localhost:3000/payment/cancel")
                .addLineItem(SessionCreateParams.LineItem.builder()
                        .setQuantity(1L)
                        .setPriceData(SessionCreateParams.LineItem.PriceData.builder()
                                .setCurrency("usd")
                                .setUnitAmount(amount*100)
                                .setProductData(SessionCreateParams
                                        .LineItem
                                        .PriceData
                                        .ProductData
                                        .builder()
                                        .setName("Top up wallet")
                                        .build()
                                ).build()
                        ).build()
                ).build();

        Session session = Session.create(params);


        return session.getUrl();
    }
    
    @Override
    public PaymentOrder saveStripePaymentOrder(Long bookingId, String paymentIntentId, Long amount, Long userId, Long salonId, String cardLast4) throws Exception {
        // If cardLast4 is not provided, try to retrieve it from Stripe PaymentIntent
        if (cardLast4 == null || cardLast4.isEmpty()) {
            try {
                Stripe.apiKey = stripeSecretKey;
                // Retrieve PaymentIntent with charges expanded
                PaymentIntentRetrieveParams retrieveParams = PaymentIntentRetrieveParams.builder()
                        .addExpand("charges.data.payment_method_details.card")
                        .build();
                PaymentIntent paymentIntent = PaymentIntent.retrieve(paymentIntentId, retrieveParams, null);
                
                // Try to get card last 4 from payment method
                if (paymentIntent.getPaymentMethod() != null) {
                    try {
                        com.stripe.model.PaymentMethod pm = com.stripe.model.PaymentMethod.retrieve(paymentIntent.getPaymentMethod().toString());
                        if (pm.getCard() != null && pm.getCard().getLast4() != null) {
                            cardLast4 = pm.getCard().getLast4();
                        }
                    } catch (Exception e) {
                        System.err.println("Failed to retrieve PaymentMethod: " + e.getMessage());
                    }
                }
                
                // Try to get from charges if payment method retrieval failed
                if ((cardLast4 == null || cardLast4.isEmpty()) && paymentIntent.getLatestCharge() != null) {
                    try {
                        Charge charge = Charge.retrieve(paymentIntent.getLatestCharge().toString());
                        if (charge.getPaymentMethodDetails() != null && charge.getPaymentMethodDetails().getCard() != null) {
                            cardLast4 = charge.getPaymentMethodDetails().getCard().getLast4();
                            System.out.println("Retrieved cardLast4 from Charge: " + cardLast4);
                        }
                    } catch (Exception e) {
                        System.err.println("Failed to retrieve Charge: " + e.getMessage());
                        e.printStackTrace();
                    }
                }
                
                // Try to get from payment_intent.charges.data[0] if still not found
                if ((cardLast4 == null || cardLast4.isEmpty())) {
                    try {
                        // List charges for this payment intent
                        ChargeCollection charges = Charge.list(
                            ChargeListParams.builder()
                                .setPaymentIntent(paymentIntentId)
                                .setLimit(1L)
                                .build()
                        );
                        if (charges != null && charges.getData() != null && !charges.getData().isEmpty()) {
                            Charge charge = charges.getData().get(0);
                            if (charge.getPaymentMethodDetails() != null && charge.getPaymentMethodDetails().getCard() != null) {
                                cardLast4 = charge.getPaymentMethodDetails().getCard().getLast4();
                                System.out.println("Retrieved cardLast4 from Charge list: " + cardLast4);
                            }
                        }
                    } catch (Exception e) {
                        System.err.println("Failed to list charges: " + e.getMessage());
                        e.printStackTrace();
                    }
                }
                
                if (cardLast4 == null || cardLast4.isEmpty()) {
                    System.out.println("Warning: Could not retrieve cardLast4 for PaymentIntent: " + paymentIntentId);
                }
            } catch (Exception e) {
                System.err.println("Failed to retrieve card last 4 from Stripe: " + e.getMessage());
                // Continue without cardLast4 if retrieval fails
            }
        }
        
        // Check if payment order already exists for this booking
        PaymentOrder existingOrder = paymentOrderRepository.findByBookingId(bookingId);
        
        if (existingOrder != null) {
            System.out.println("Found existing PaymentOrder - ID: " + existingOrder.getId() + ", Current Amount: " + existingOrder.getAmount() + " (likely in dollars from old createOrder method)");
            
            // Update existing order with payment intent ID, amount, and card last 4
            existingOrder.setStripePaymentIntentId(paymentIntentId);
            
            // If the existing amount is less than 100, it was stored in dollars (from old createOrder)
            // We need to ensure we're using the amount in cents from Stripe
            if (existingOrder.getAmount() != null && existingOrder.getAmount() < 100) {
                System.out.println("Existing amount is in dollars, will be replaced with cents amount: " + amount);
            }
            existingOrder.setAmount(amount); // Update amount (in cents from Stripe)
            existingOrder.setStatus(PaymentOrderStatus.SUCCESS);
            existingOrder.setPaymentMethod(PaymentMethod.STRIPE);
            if (cardLast4 != null && !cardLast4.isEmpty()) {
                existingOrder.setCardLast4(cardLast4);
                System.out.println("Setting cardLast4: " + cardLast4);
            }
            PaymentOrder savedOrder = paymentOrderRepository.save(existingOrder);
            System.out.println("Updated PaymentOrder - ID: " + savedOrder.getId() + ", Amount: " + savedOrder.getAmount() + ", Amount (dollars): " + (savedOrder.getAmount() / 100.0) + ", CardLast4: " + savedOrder.getCardLast4());
            return savedOrder;
        } else {
            // Create new payment order
            PaymentOrder order = new PaymentOrder();
            order.setBookingId(bookingId);
            order.setStripePaymentIntentId(paymentIntentId);
            order.setAmount(amount);
            order.setUserId(userId);
            order.setSalonId(salonId);
            order.setPaymentMethod(PaymentMethod.STRIPE);
            order.setStatus(PaymentOrderStatus.SUCCESS);
            if (cardLast4 != null && !cardLast4.isEmpty()) {
                order.setCardLast4(cardLast4);
                System.out.println("Setting cardLast4: " + cardLast4);
            }
            PaymentOrder savedOrder = paymentOrderRepository.save(order);
            System.out.println("Created PaymentOrder - ID: " + savedOrder.getId() + ", Amount: " + savedOrder.getAmount() + ", CardLast4: " + savedOrder.getCardLast4());
            return savedOrder;
        }
    }
    
    @Override
    public PaymentOrder refundPayment(Long bookingId) throws StripeException, Exception {
        System.out.println("=== Processing Refund for Booking ID: " + bookingId + " ===");
        
        PaymentOrder paymentOrder = paymentOrderRepository.findByBookingId(bookingId);
        
        if (paymentOrder == null) {
            throw new Exception("Payment order not found for booking ID: " + bookingId);
        }
        
        System.out.println("Found PaymentOrder - ID: " + paymentOrder.getId() + ", Status: " + paymentOrder.getStatus() + ", Amount: " + paymentOrder.getAmount());
        
        // Check if already refunded
        if (paymentOrder.getStatus() == PaymentOrderStatus.REFUNDED) {
            System.out.println("Payment has already been refunded");
            return paymentOrder;
        }
        
        if (paymentOrder.getPaymentMethod() != PaymentMethod.STRIPE) {
            throw new Exception("Refunds are only supported for Stripe payments. Payment method: " + paymentOrder.getPaymentMethod());
        }
        
        // Check if Stripe PaymentIntent ID exists
        if (paymentOrder.getStripePaymentIntentId() == null || paymentOrder.getStripePaymentIntentId().isEmpty()) {
            System.out.println("Stripe PaymentIntent ID not found in PaymentOrder. Payment may not have been processed through Stripe.");
            
            // If there's no PaymentIntent ID but payment status is PENDING, it means payment was never completed
            if (paymentOrder.getStatus() == PaymentOrderStatus.PENDING) {
                throw new Exception("Cannot refund payment that was never completed. Payment status is PENDING and no Stripe PaymentIntent ID found.");
            }
            
            // If status is SUCCESS but no PaymentIntent ID, payment might have been made through another method
            if (paymentOrder.getStatus() == PaymentOrderStatus.SUCCESS) {
                throw new Exception("Payment was successful but Stripe PaymentIntent ID is missing. Cannot process Stripe refund without PaymentIntent ID.");
            }
            
            throw new Exception("Stripe PaymentIntent ID not found for this payment order");
        }
        
        Stripe.apiKey = stripeSecretKey;
        
        // Retrieve the PaymentIntent to verify status
        PaymentIntent paymentIntent;
        try {
            paymentIntent = PaymentIntent.retrieve(paymentOrder.getStripePaymentIntentId());
        } catch (StripeException e) {
            throw new Exception("Failed to retrieve PaymentIntent from Stripe: " + e.getMessage());
        }
        
        System.out.println("PaymentIntent Status: " + paymentIntent.getStatus() + ", Amount: " + paymentIntent.getAmount());
        
        // Verify that Stripe payment actually succeeded
        if (paymentIntent.getStatus() != "succeeded") {
            throw new Exception("PaymentIntent is not in succeeded status. Current status: " + paymentIntent.getStatus() + ". Cannot refund a payment that hasn't succeeded.");
        }
        
        // If PaymentOrder status is PENDING but Stripe payment succeeded, update status to SUCCESS
        // This handles cases where saveStripePaymentOrder didn't update the status correctly
        if (paymentOrder.getStatus() == PaymentOrderStatus.PENDING) {
            System.out.println("PaymentOrder status is PENDING but Stripe payment succeeded. Updating status to SUCCESS before refunding.");
            paymentOrder.setStatus(PaymentOrderStatus.SUCCESS);
            paymentOrderRepository.save(paymentOrder);
        }
        
        // Check status again after potential update
        if (paymentOrder.getStatus() != PaymentOrderStatus.SUCCESS && paymentOrder.getStatus() != PaymentOrderStatus.REFUNDED) {
            throw new Exception("Cannot refund payment that is not successful. Current status: " + paymentOrder.getStatus());
        }
        
        // Ensure amount is in cents (handle old format where amount might be in dollars)
        Long refundAmount = paymentOrder.getAmount();
        if (refundAmount < 100) {
            // Amount is likely in dollars (old format), convert to cents
            System.out.println("Amount is less than 100, treating as dollars and converting to cents");
            refundAmount = refundAmount * 100;
            System.out.println("Converted refund amount from dollars to cents: " + refundAmount);
        }
        
        System.out.println("Creating refund - Amount: " + refundAmount + " cents ($" + (refundAmount / 100.0) + ")");
        
        // Create refund
        RefundCreateParams refundParams = RefundCreateParams.builder()
                .setPaymentIntent(paymentOrder.getStripePaymentIntentId())
                .setAmount(refundAmount) // Amount in cents
                .build();
        
        Refund refund = Refund.create(refundParams);
        
        System.out.println("Refund created successfully - Refund ID: " + refund.getId() + ", Status: " + refund.getStatus() + ", Amount: " + refund.getAmount());
        
        // Update payment order status
        paymentOrder.setStatus(PaymentOrderStatus.REFUNDED);
        paymentOrderRepository.save(paymentOrder);
        
        System.out.println("PaymentOrder status updated to REFUNDED");
        
        return paymentOrder;
    }
    
    @Override
    public PaymentOrder getPaymentOrderByBookingId(Long bookingId) throws Exception {
        PaymentOrder paymentOrder = paymentOrderRepository.findByBookingId(bookingId);
        
        if (paymentOrder == null) {
            throw new Exception("Payment order not found for booking ID: " + bookingId);
        }
        
        return paymentOrder;
    }
}
