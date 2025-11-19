import axios from "axios";
import {
  CREATE_PAYMENT_INTENT_REQUEST,
  CREATE_PAYMENT_INTENT_SUCCESS,
  CREATE_PAYMENT_INTENT_FAILURE,
  PROCEED_PAYMENT_REQUEST,
  PROCEED_PAYMENT_SUCCESS,
  PROCEED_PAYMENT_FAILURE,
} from "./actionTypes";
import api from "../../config/api";

export const createPaymentIntent = (amount) => async (dispatch) => {
  dispatch({ type: CREATE_PAYMENT_INTENT_REQUEST });
  try {
    // Ensure amount is a valid number
    const amountInCents = typeof amount === 'number' ? Math.round(amount) : parseInt(amount, 10);
    
    if (!amountInCents || amountInCents <= 0 || isNaN(amountInCents)) {
      throw new Error("Invalid amount: " + amount);
    }
    
    // Stripe minimum is $0.50 USD = 50 cents
    if (amountInCents < 50) {
      throw new Error(`Amount must be at least $0.50 USD (50 cents). Current amount: $${(amountInCents / 100).toFixed(2)} USD`);
    }
    
    console.log("Creating payment intent with amount (cents):", amountInCents);
    
    const jwt = localStorage.getItem("jwt");
    const response = await api.post("/api/payments/create-intent", {
      amount: amountInCents, // amount should be in cents
    }, {
      headers: jwt ? { Authorization: `Bearer ${jwt}` } : {}
    });
    
    dispatch({
      type: CREATE_PAYMENT_INTENT_SUCCESS,
      payload: response.data.clientSecret,
    });
    
    return response.data.clientSecret;
  } catch (error) {
    console.error("Payment intent creation failed", error);
    console.error("Error response:", error.response?.data);
    console.error("Error status:", error.response?.status);
    console.error("Error config:", error.config);
    console.error("Full error:", JSON.stringify(error.response?.data, null, 2));
    
    const errorMessage = error.response?.data?.error || 
                        error.response?.data?.amount || 
                        error.response?.data?.message ||
                        error.message;
    
    dispatch({
      type: CREATE_PAYMENT_INTENT_FAILURE,
      payload: errorMessage || "Failed to create payment intent",
    });
    throw error;
  }
};

export const paymentScuccess =
  ({ paymentId, paymentLinkId, jwt }) =>
  async (dispatch) => {
    dispatch({ type: PROCEED_PAYMENT_REQUEST });

    try {
      const response = await api.patch("/api/payments/proceed", null, {
        headers: { Authorization: `Bearer ${jwt}` },
        params: { paymentId, paymentLinkId },
      });

      dispatch({
        type: PROCEED_PAYMENT_SUCCESS,
        payload: response.data,
      });
      
      console.log("Payment", response.data);
    } catch (error) {
        console.log("Payment failed", error);

      dispatch({
        type: PROCEED_PAYMENT_FAILURE,
        payload: error.response ? error.response.data : error.message,
      });
    }
  };

export const saveStripePayment = ({ bookingId, paymentIntentId, amount, salonId, cardLast4, jwt }) => async (dispatch) => {
  try {
    const response = await api.post("/api/payments/save-stripe-payment", {
      bookingId,
      paymentIntentId,
      amount,
      salonId,
      cardLast4,
    }, {
      headers: { Authorization: `Bearer ${jwt}` }
    });
    
    console.log("Stripe payment saved:", response.data);
    return response.data;
  } catch (error) {
    console.error("Failed to save Stripe payment:", error);
    throw error;
  }
};
