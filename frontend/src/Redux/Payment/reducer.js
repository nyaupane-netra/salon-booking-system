import {
    CREATE_PAYMENT_INTENT_REQUEST,
    CREATE_PAYMENT_INTENT_SUCCESS,
    CREATE_PAYMENT_INTENT_FAILURE,
    PROCEED_PAYMENT_REQUEST,
    PROCEED_PAYMENT_SUCCESS,
    PROCEED_PAYMENT_FAILURE,
  } from "./actionTypes";
  

  
  const initialState = {
    loading: false,
    success: null,
    error: null,
    clientSecret: null,
  };
  

  const proceedPaymentReducer = (state = initialState, action) => {
    switch (action.type) {
      case CREATE_PAYMENT_INTENT_REQUEST:
        return {
          ...state,
          loading: true,
          error: null,
          clientSecret: null,
        };
      case CREATE_PAYMENT_INTENT_SUCCESS:
        return {
          ...state,
          loading: false,
          clientSecret: action.payload,
          error: null,
        };
      case CREATE_PAYMENT_INTENT_FAILURE:
        return {
          ...state,
          loading: false,
          clientSecret: null,
          error: action.payload,
        };
      case PROCEED_PAYMENT_REQUEST:
        return {
          ...state,
          loading: true,
          success: null,
          error: null,
        };
      case PROCEED_PAYMENT_SUCCESS:
        return {
          ...state,
          loading: false,
          success: action.payload, // `true` or `false`
          error: null,
        };
      case PROCEED_PAYMENT_FAILURE:
        return {
          ...state,
          loading: false,
          success: false,
          error: action.payload,
        };
      default:
        return state;
    }
  };
  

  export default proceedPaymentReducer;
