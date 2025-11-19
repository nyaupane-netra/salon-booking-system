import React, { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate, useLocation } from "react-router-dom";
import {
  Elements,
  CardElement,
  useStripe,
  useElements,
} from "@stripe/react-stripe-js";
import { loadStripe } from "@stripe/stripe-js";
import { Button, Card, CircularProgress, Alert } from "@mui/material";
import { createPaymentIntent, saveStripePayment } from "../../../Redux/Payment/action";
import formatCurrency from "../../../util/formatCurrency";

// Initialize Stripe - Make sure to set REACT_APP_STRIPE_PUBLISHABLE_KEY in your .env file
// You can find your publishable key in the Stripe Dashboard under Developers > API keys
const stripePromise = loadStripe(
  process.env.REACT_APP_STRIPE_PUBLISHABLE_KEY || "pk_test_placeholder"
);

const PaymentForm = ({ amount, bookingId, booking, onSuccess }) => {
  const stripe = useStripe();
  const elements = useElements();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const payment = useSelector((store) => store.payment);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!stripe || !elements) {
      return;
    }

    setIsProcessing(true);
    setError(null);

    try {
      // Get the card element
      const cardElement = elements.getElement(CardElement);

      // Create payment intent if not already created
      let clientSecret = payment?.clientSecret;
      if (!clientSecret) {
        // amount is already in cents
        clientSecret = await dispatch(createPaymentIntent(amount));
      }

      // Confirm the payment with Stripe
      const { error: confirmError, paymentIntent } =
        await stripe.confirmCardPayment(clientSecret, {
          payment_method: {
            card: cardElement,
          },
        });

      if (confirmError) {
        console.error("Stripe confirmation error:", confirmError);
        console.error("Error code:", confirmError.code);
        console.error("Error type:", confirmError.type);
        setError(confirmError.message || "Payment failed. Please try again.");
        setIsProcessing(false);
      } else if (paymentIntent) {
        console.log("PaymentIntent status:", paymentIntent.status);
        if (paymentIntent.status === "succeeded") {
          // Payment succeeded - save payment order
          try {
            const jwt = localStorage.getItem("jwt");
            // Try to get card last 4 digits from payment intent if available
            let cardLast4 = null;
            console.log("PaymentIntent object:", paymentIntent);
            console.log("PaymentIntent charges:", paymentIntent.charges);
            console.log("PaymentIntent payment_method_details:", paymentIntent.payment_method_details);
            
            if (paymentIntent.payment_method_details?.card?.last4) {
              cardLast4 = paymentIntent.payment_method_details.card.last4;
              console.log("Got cardLast4 from payment_method_details:", cardLast4);
            } else if (paymentIntent.charges?.data?.[0]?.payment_method_details?.card?.last4) {
              cardLast4 = paymentIntent.charges.data[0].payment_method_details.card.last4;
              console.log("Got cardLast4 from charges.data[0]:", cardLast4);
            } else {
              console.log("Could not get cardLast4 from PaymentIntent, backend will try to retrieve it");
            }
            
            // Amount should already be in cents from the useEffect above
            // But double-check to be safe (if somehow it's less than 100, it's likely in dollars)
            let amountInCents = amount;
            if (amount < 100) {
              console.warn("Amount is less than 100, converting from dollars to cents");
              amountInCents = amount * 100;
            }
            console.log("Saving payment - original amount:", amount, "amount (cents):", amountInCents, "amount (dollars):", amountInCents / 100);
            
            // Final verification: amount should be at least 50 cents (Stripe minimum)
            if (amountInCents < 50) {
              console.error("ERROR: Amount is too small:", amountInCents, "cents. This should not happen!");
              throw new Error("Invalid amount: " + amountInCents);
            }
            
            // Get salonId from booking object
            const salonIdValue = booking?.salonId || booking?.salon?.id || null;
            console.log("Booking object:", booking);
            console.log("SalonId from booking:", salonIdValue);
            
            // Ensure bookingId is available - if not, we can't save the payment
            if (!bookingId) {
              throw new Error("Booking ID is required to save payment. Please ensure the booking was created successfully.");
            }
            
            await dispatch(saveStripePayment({
              bookingId: bookingId,
              paymentIntentId: paymentIntent.id,
              amount: amountInCents, // Amount in cents
              salonId: salonIdValue,
              cardLast4: cardLast4,
              jwt: jwt
            }));
            
            onSuccess(paymentIntent.id);
            navigate(`/payment-success/${bookingId}?payment_intent=${paymentIntent.id}&payment_intent_client_secret=${clientSecret}`);
          } catch (saveError) {
            console.error("Failed to save payment order:", saveError);
            // Still navigate to success page even if saving fails
            // The payment was successful, we just couldn't save the record
            onSuccess(paymentIntent.id);
            navigate(`/payment-success/${bookingId}?payment_intent=${paymentIntent.id}&payment_intent_client_secret=${clientSecret}`);
          }
        } else if (paymentIntent.status === "requires_action") {
          // Payment requires additional action (3D Secure, etc.)
          setError("Payment requires additional authentication. Please complete the verification.");
          setIsProcessing(false);
        } else {
          setError(`Payment status: ${paymentIntent.status}. Please try again.`);
          setIsProcessing(false);
        }
      }
    } catch (err) {
      console.error("Payment error:", err);
      setError(err.message || "An error occurred during payment");
      setIsProcessing(false);
    }
  };

  const cardElementOptions = {
    style: {
      base: {
        fontSize: "16px",
        color: "#424770",
        "::placeholder": {
          color: "#aab7c4",
        },
      },
      invalid: {
        color: "#9e2146",
      },
    },
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="border rounded-lg p-4 bg-white">
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Card Details
        </label>
        <CardElement options={cardElementOptions} />
      </div>

      {error && (
        <Alert severity="error" onClose={() => setError(null)}>
          {error}
        </Alert>
      )}

      <div className="flex items-center justify-between pt-4 border-t">
        <div>
          <p className="text-sm text-gray-600">Total Amount</p>
          <p className="text-2xl font-bold text-primary-color">
            {formatCurrency(amount / 100)}
          </p>
        </div>
        <Button
          type="submit"
          variant="contained"
          disabled={!stripe || isProcessing || payment?.loading}
          sx={{ py: 1.5, px: 4 }}
        >
          {isProcessing || payment?.loading ? (
            <>
              <CircularProgress size={20} sx={{ mr: 1 }} color="inherit" />
              Processing...
            </>
          ) : (
            `Pay ${formatCurrency(amount / 100)}`
          )}
        </Button>
      </div>
    </form>
  );
};

const StripePayment = () => {
  const location = useLocation();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const payment = useSelector((store) => store.payment);
  const booking = location.state?.booking || null;
  const [amount, setAmount] = useState(null);
  const [bookingId, setBookingId] = useState(null);

  useEffect(() => {
    // Get booking data from location state or fetch from Redux
    if (booking) {
      // Always recalculate from services if available to ensure accuracy
      // Service prices are in dollars, so we convert to cents
      let amountInCents;
      
      if (booking.services && booking.services.length > 0) {
        // Recalculate from services (prices are in dollars)
        const totalPriceInDollars = booking.services.reduce((sum, service) => sum + (service.price || 0), 0);
        amountInCents = Math.round(totalPriceInDollars * 100);
        console.log("Recalculated amount from services - dollars:", totalPriceInDollars, "cents:", amountInCents);
      } else {
        // Fallback: use booking.totalPrice, but check if it needs conversion
        // If less than 100, assume it's in dollars (since minimum Stripe is 50 cents)
        amountInCents = booking.totalPrice < 100 ? booking.totalPrice * 100 : booking.totalPrice;
        console.log("Using booking.totalPrice - original:", booking.totalPrice, "converted to cents:", amountInCents);
      }
      
      setAmount(amountInCents);
      setBookingId(booking.id);
    } else {
      // If no booking data, redirect back
      navigate("/");
    }
  }, [booking, navigate]);

  useEffect(() => {
    // Create payment intent when component mounts
    if (amount && !payment?.clientSecret && !payment?.loading) {
      // amount is already in cents
      dispatch(createPaymentIntent(amount));
    }
  }, [amount, dispatch, payment?.clientSecret, payment?.loading]);

  if (!booking || !amount) {
    return (
      <div className="min-h-[90vh] flex justify-center items-center">
        <CircularProgress />
      </div>
    );
  }

  const handlePaymentSuccess = (paymentIntentId) => {
    console.log("Payment successful:", paymentIntentId);
    // Additional success handling can be added here
  };

  return (
    <div className="min-h-[90vh] flex justify-center items-center py-12 px-4">
      <Card className="w-full max-w-2xl p-8 shadow-lg">
        <div className="space-y-6">
          <div>
            <h1 className="text-3xl font-bold text-gray-800 mb-2">
              Complete Your Payment
            </h1>
            <p className="text-gray-600">
              Please enter your payment details to complete your booking
            </p>
          </div>

          <div className="bg-gray-50 rounded-lg p-4 space-y-2">
            <h2 className="font-semibold text-gray-800">Booking Details</h2>
            <div className="text-sm text-gray-600 space-y-1">
              {booking.salon && (
                <p>
                  <span className="font-medium">Salon:</span> {booking.salon.name}
                </p>
              )}
              {booking.startTime && (
                <p>
                  <span className="font-medium">Date:</span>{" "}
                  {booking.startTime.split("T")[0]}
                </p>
              )}
              {booking.startTime && (
                <p>
                  <span className="font-medium">Time:</span>{" "}
                  {booking.startTime.split("T")[1]?.substring(0, 5)} -{" "}
                  {booking.endTime?.split("T")[1]?.substring(0, 5)}
                </p>
              )}
              {booking.services && booking.services.length > 0 && (
                <div>
                  <span className="font-medium">Services:</span>
                  <ul className="list-disc list-inside ml-2">
                    {booking.services.map((service) => (
                      <li key={service.id}>{service.name}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>

          {payment?.error && (
            <Alert severity="error" onClose={() => {}}>
              {typeof payment.error === "string"
                ? payment.error
                : payment.error?.error || payment.error?.amount || "Failed to initialize payment"}
              <div style={{ marginTop: "8px", fontSize: "12px" }}>
                Please check the console for more details.
              </div>
            </Alert>
          )}

          <Elements stripe={stripePromise}>
            <PaymentForm
              amount={amount}
              bookingId={bookingId}
              booking={booking}
              onSuccess={handlePaymentSuccess}
            />
          </Elements>

          <Button
            variant="outlined"
            fullWidth
            onClick={() => navigate(-1)}
            sx={{ mt: 2 }}
          >
            Cancel
          </Button>
        </div>
      </Card>
    </div>
  );
};

export default StripePayment;

