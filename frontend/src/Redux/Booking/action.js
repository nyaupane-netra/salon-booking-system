import axios from "axios";
import {
  CREATE_BOOKING_REQUEST,
  CREATE_BOOKING_SUCCESS,
  CREATE_BOOKING_FAILURE,
  FETCH_CUSTOMER_BOOKINGS_REQUEST,
  FETCH_CUSTOMER_BOOKINGS_SUCCESS,
  FETCH_CUSTOMER_BOOKINGS_FAILURE,
  FETCH_SALON_BOOKINGS_REQUEST,
  FETCH_SALON_BOOKINGS_SUCCESS,
  FETCH_SALON_BOOKINGS_FAILURE,
  FETCH_BOOKING_BY_ID_REQUEST,
  FETCH_BOOKING_BY_ID_SUCCESS,
  FETCH_BOOKING_BY_ID_FAILURE,
  UPDATE_BOOKING_STATUS_REQUEST,
  UPDATE_BOOKING_STATUS_SUCCESS,
  UPDATE_BOOKING_STATUS_FAILURE,
  GET_SALON_REPORT_REQUEST,
  GET_SALON_REPORT_SUCCESS,
  GET_SALON_REPORT_FAILURE,
  FETCH_BOOKED_SLOTS_REQUEST,
  FETCH_BOOKED_SLOTS_SUCCESS,
  FETCH_BOOKED_SLOTS_FAILURE,
  BOOKING_UPDATE_RECEIVED,
} from "./actionTypes";
import api from "../../config/api";

const API_BASE_URL = "/api/bookings";

export const createBooking = ({jwt, salonId, bookingData, navigate, bookingPreview}) => async (dispatch) => {
  dispatch({ type: CREATE_BOOKING_REQUEST });
  try {
    const { data } = await api.post(
      API_BASE_URL,
      bookingData,
      {
        headers: { Authorization: `Bearer ${jwt}` },
        params: { salonId, paymentMethod:"STRIPE" },
      }
    );
    console.log(" create booking response:", data);
    
    // The response contains PaymentLinkResponse which doesn't have booking ID
    // We need to fetch the booking ID from the backend or use another method
    // For now, we'll need to get it from the PaymentOrder or fetch most recent booking
    // But since PaymentOrder is created during booking creation, we can query it
    // However, the simplest approach is to fetch the most recent booking after creation
    
    // Fetch the booking ID from the most recent booking for this user
    let bookingId = null;
    try {
      const bookingsResponse = await api.get(`${API_BASE_URL}/customer`, {
        headers: { Authorization: `Bearer ${jwt}` }
      });
      if (bookingsResponse.data && Array.isArray(bookingsResponse.data) && bookingsResponse.data.length > 0) {
        // Get the most recent booking (assuming they're sorted by creation time, or get the first one)
        // Or find by matching salonId and startTime
        const matchingBooking = bookingsResponse.data.find(
          b => b.salonId === salonId && 
          b.startTime === bookingData.startTime
        );
        if (matchingBooking) {
          bookingId = matchingBooking.id;
          console.log("Found booking ID from recent bookings:", bookingId);
        } else if (bookingsResponse.data.length > 0) {
          // Fallback: use the first/most recent booking
          bookingId = bookingsResponse.data[0].id;
          console.log("Using most recent booking ID:", bookingId);
        }
      }
    } catch (error) {
      console.error("Failed to fetch booking ID:", error);
    }
    
    // Use the totalPrice from bookingPreview (already converted to cents in SalonServiceDetails)
    // If not available, calculate from services (convert dollars to cents)
    let totalPriceInCents = bookingPreview?.totalPrice || 0;
    if (!totalPriceInCents && bookingPreview?.services) {
      const totalPriceInDollars = bookingPreview.services.reduce((sum, service) => sum + (service.price || 0), 0);
      totalPriceInCents = Math.round(totalPriceInDollars * 100);
    }
    
    // Create booking object for payment page using preview data
    const bookingForPayment = {
      id: bookingId || bookingPreview?.id || null, // Use fetched booking ID
      services: bookingPreview?.services || [],
      salon: bookingPreview?.salon || null,
      salonId: salonId, // Add salonId to booking object
      startTime: bookingData.startTime,
      endTime: bookingPreview?.endTime || null,
      totalPrice: totalPriceInCents, // Price in cents
      status: "PENDING"
    };
    
    console.log("Booking for payment:", bookingForPayment);
    
    // Navigate to payment page with booking data
    if (navigate) {
      navigate("/payment", { 
        state: { 
          booking: bookingForPayment
        } 
      });
    } else {
      // Fallback to old behavior if navigate is not available
      if (data.payment_link_url) {
        window.location.href = data.payment_link_url;
      }
    }
    
    dispatch({ type: CREATE_BOOKING_SUCCESS, payload: data });
  } catch (error) {
    console.log("error creating booking ",error)
    dispatch({ type: CREATE_BOOKING_FAILURE, payload: error.response?.data?.message });
  }
};

export const fetchCustomerBookings = (jwt) => async (dispatch) => {
  dispatch({ type: FETCH_CUSTOMER_BOOKINGS_REQUEST });
  try {
    const { data } = await api.get(`${API_BASE_URL}/customer`, {
      headers: { Authorization: `Bearer ${jwt}` },
    });
    console.log("customer bookings ",data)
    dispatch({ type: FETCH_CUSTOMER_BOOKINGS_SUCCESS, payload: data });
  } catch (error) {
    console.log("error ",error)
    dispatch({ type: FETCH_CUSTOMER_BOOKINGS_FAILURE, payload: error.message });
  }
};

export const fetchSalonBookings = ({jwt}) => async (dispatch) => {
  dispatch({ type: FETCH_SALON_BOOKINGS_REQUEST });
  try {
    const { data } = await api.get(`${API_BASE_URL}/salon`,{
      headers: { Authorization: `Bearer ${jwt}` },
    });
    console.log("salon bookings ",data)
    dispatch({ type: FETCH_SALON_BOOKINGS_SUCCESS, payload: data });
  } catch (error) {
    console.log("error fetching salon bookings ",error)
    dispatch({ type: FETCH_SALON_BOOKINGS_FAILURE, payload: error.message });
  }
};


export const fetchBookingById = (bookingId) => async (dispatch) => {
  dispatch({ type: FETCH_BOOKING_BY_ID_REQUEST });
  try {
    const { data } = await api.get(`${API_BASE_URL}/${bookingId}`);
    dispatch({ type: FETCH_BOOKING_BY_ID_SUCCESS, payload: data });
  } catch (error) {
    dispatch({ type: FETCH_BOOKING_BY_ID_FAILURE, payload: error.message });
  }
};

export const updateBookingStatus = ({bookingId, status, jwt}) => async (dispatch) => {
  dispatch({ type: UPDATE_BOOKING_STATUS_REQUEST });
  try {
    const { data } = await api.put(`${API_BASE_URL}/${bookingId}/status`, null, {
      headers: { Authorization: `Bearer ${jwt}` },
      params: { status },
    });
    console.log("update booking status ",data)
    dispatch({ type: UPDATE_BOOKING_STATUS_SUCCESS, payload: data });
  } catch (error) {
    console.log("error updating booking status ",error)
    dispatch({ type: UPDATE_BOOKING_STATUS_FAILURE, payload: error.message });
  }
};

export const getSalonReport = (jwt) => async (dispatch) => {
  try {
      dispatch({ type: GET_SALON_REPORT_REQUEST });

      
      const response = await api.get('/api/bookings/report', {
          headers: {
              'Authorization': `Bearer ${jwt}`
          }
      });

      dispatch({
          type: GET_SALON_REPORT_SUCCESS,
          payload: response.data, 
      });
      console.log("bookings report ",response.data)
  } catch (error) {
    console.log("error ",error)
      
      dispatch({
          type: GET_SALON_REPORT_FAILURE,
          payload: error.response ? error.response.data : error.message, 
      });
  }
};



export const fetchBookedSlotsRequest = () => ({
  type: FETCH_BOOKED_SLOTS_REQUEST,
});

export const fetchBookedSlotsSuccess = (slots) => ({
  type: FETCH_BOOKED_SLOTS_SUCCESS,
  payload: slots,
});

export const fetchBookedSlotsFailure = (error) => ({
  type: FETCH_BOOKED_SLOTS_FAILURE,
  payload: error,
});

// Thunk action to fetch booked slots
export const fetchBookedSlots = ({salonId, date, jwt}) => async (dispatch) => {
  dispatch(fetchBookedSlotsRequest());

  try {
    const response = await api.get(
      `${API_BASE_URL}/slots/salon/${salonId}/date/${date}`,
      {
        headers: {
          Authorization: `Bearer ${jwt}`,
        },
      }
    );
    console.log("fetch booked slots: ", response.data);
    dispatch(fetchBookedSlotsSuccess(response.data));
  } catch (error) {
    console.log("fetch booked slots error - : ",error);
    dispatch(fetchBookedSlotsFailure(error.message));
  }
};

// Action for real-time booking updates
export const updateBookingFromWebSocket = (bookingUpdate) => ({
  type: BOOKING_UPDATE_RECEIVED,
  payload: bookingUpdate,
});



