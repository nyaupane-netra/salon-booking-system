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
  GET_SALON_REPORT_SUCCESS,
  FETCH_BOOKED_SLOTS_REQUEST,
  FETCH_BOOKED_SLOTS_SUCCESS,
  FETCH_BOOKED_SLOTS_FAILURE,
  BOOKING_UPDATE_RECEIVED,
} from "./actionTypes";

const initialState = {
  bookings: [],
  slots: [],
  booking: null,
  loading: false,
  error: null,
  report:null,
};

const bookingReducer = (state = initialState, action) => {
  switch (action.type) {
    case CREATE_BOOKING_REQUEST:
    case FETCH_CUSTOMER_BOOKINGS_REQUEST:
    case FETCH_SALON_BOOKINGS_REQUEST:
    case FETCH_BOOKING_BY_ID_REQUEST:
    case UPDATE_BOOKING_STATUS_REQUEST:
    case FETCH_BOOKED_SLOTS_REQUEST:
      return { ...state, loading: true, error: null };

    case CREATE_BOOKING_SUCCESS:
      return { ...state, loading: false, booking: action.payload };

    case FETCH_CUSTOMER_BOOKINGS_SUCCESS:
    case FETCH_SALON_BOOKINGS_SUCCESS:
      return { ...state, loading: false, bookings: action.payload };

    case FETCH_BOOKING_BY_ID_SUCCESS:
      return { ...state, loading: false, booking: action.payload };

    case UPDATE_BOOKING_STATUS_SUCCESS:
      return {
        ...state,
        loading: false,
        bookings: state.bookings.map((item) =>
          item.id === action.payload.id ? action.payload : item
        ),
      };

    case BOOKING_UPDATE_RECEIVED:
      // Update or add booking in the list
      const bookingExists = state.bookings.some(
        (item) => item.id === action.payload.id
      );
      return {
        ...state,
        bookings: bookingExists
          ? state.bookings.map((item) =>
              item.id === action.payload.id ? action.payload : item
            )
          : [...state.bookings, action.payload],
      };

    case GET_SALON_REPORT_SUCCESS:
      return {
        ...state,
        loading: false,
        report: action.payload,
      };
      case FETCH_BOOKED_SLOTS_SUCCESS:
        return {
          ...state,
          loading: false,
          slots: action.payload,
          error: null,
        };

      case FETCH_BOOKED_SLOTS_FAILURE:
        // Non-blocking error - slots fetching failure shouldn't prevent booking
        // Just log and set empty slots, don't set global error
        console.warn("Failed to fetch booked slots:", action.payload);
        return {
          ...state,
          loading: false,
          slots: [], // Empty slots - user can still book, just won't see existing bookings
          // Don't set error here - this is a non-critical feature
        };

    case CREATE_BOOKING_FAILURE:
    case FETCH_CUSTOMER_BOOKINGS_FAILURE:
    case FETCH_SALON_BOOKINGS_FAILURE:
    case FETCH_BOOKING_BY_ID_FAILURE:
    case UPDATE_BOOKING_STATUS_FAILURE:
      return { ...state, loading: false, error: action.payload };

    default:
      return state;
  }
};

export default bookingReducer;
