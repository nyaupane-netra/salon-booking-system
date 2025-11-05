import React, { useEffect, useCallback } from "react";
import BookingCard from "./BookingCard";
import { useDispatch, useSelector } from "react-redux";
import { fetchCustomerBookings, updateBookingFromWebSocket } from "../../../Redux/Booking/action";
import useBookingWebSocket from "../../../util/useBookingWebSocket";
import { Snackbar, Alert } from "@mui/material";

const Bookings = () => {
  const dispatch = useDispatch();
  const booking = useSelector((store) => store.booking);
  const [notification, setNotification] = React.useState({ open: false, message: "" });

  useEffect(() => {
    dispatch(fetchCustomerBookings(localStorage.getItem("jwt")));
  }, [dispatch]);

  const handleBookingUpdate = useCallback((bookingUpdate) => {
    dispatch(updateBookingFromWebSocket(bookingUpdate));
    setNotification({
      open: true,
      message: `Booking ${bookingUpdate.status === "CONFIRMED" ? "confirmed" : bookingUpdate.status === "CANCELLED" ? "cancelled" : "updated"}!`,
    });
  }, [dispatch]);

  const { connected } = useBookingWebSocket("customer", handleBookingUpdate);

  const handleCloseNotification = () => {
    setNotification({ ...notification, open: false });
  };

  return (
    <div className="px-5 md:flex flex-col items-center mt-10 min-h-screen animate-fade-in">
      <div className="w-full md:w-[35rem]">
        <div className="flex items-center justify-between mb-5">
          <h1 className="text-3xl font-bold">My Bookings</h1>
          {connected && (
            <div className="flex items-center gap-2 text-sm text-green-600">
              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
              <span>Live updates</span>
            </div>
          )}
        </div>
        <div className="space-y-4">
          {booking.loading ? (
            <div className="flex justify-center py-10">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-color"></div>
            </div>
          ) : booking.bookings.length === 0 ? (
            <div className="text-center py-10 text-gray-500">
              <p>No bookings found</p>
            </div>
          ) : (
            booking.bookings.map((item) => (
              <div key={item.id} className="animate-slide-up">
                <BookingCard booking={item} />
              </div>
            ))
          )}
        </div>
      </div>
      <Snackbar
        open={notification.open}
        autoHideDuration={4000}
        onClose={handleCloseNotification}
        anchorOrigin={{ vertical: "top", horizontal: "right" }}
      >
        <Alert onClose={handleCloseNotification} severity="info" sx={{ width: "100%" }}>
          {notification.message}
        </Alert>
      </Snackbar>
    </div>
  );
};

export default Bookings;
