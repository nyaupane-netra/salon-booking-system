import React from "react";
import ArrowRightAltIcon from "@mui/icons-material/ArrowRightAlt";
import ReceiptIcon from "@mui/icons-material/Receipt";
import { Button } from "@mui/material";
import { useDispatch } from "react-redux";
import { useNavigate } from "react-router-dom";
import { updateBookingStatus } from "../../../Redux/Booking/action";
import formatCurrency from "../../../util/formatCurrency";

const BookingCard = ({ booking }) => {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const handleCancelBooking = () => {
    // const status=booking.status==="CANCELLED"?"PENDING":"CANCELLED"
    dispatch(
      updateBookingStatus({
        bookingId: booking.id,
        status: "CANCELLED",
        jwt: localStorage.getItem("jwt"),
      })
    );
  };
  const getStatusColor = () => {
    switch (booking.status) {
      case "CONFIRMED":
        return "text-green-600 bg-green-50";
      case "CANCELLED":
        return "text-red-600 bg-red-50";
      case "PENDING":
        return "text-blue-600 bg-blue-50";
      default:
        return "text-gray-600 bg-gray-50";
    }
  };

  return (
    <div className="p-5 rounded-lg bg-white shadow-md hover:shadow-lg transition-smooth hover-lift md:flex items-center justify-between gap-4 border border-gray-100 animate-scale-in">
      <div className="space-y-3 flex-1">
        <div className="flex items-center justify-between">
          <h1 className="text-xl md:text-2xl font-bold text-gray-800">{booking.salon?.name || "Salon"}</h1>
          <span className={`px-3 py-1 rounded-full text-xs font-semibold ${getStatusColor()}`}>
            {booking.status}
          </span>
        </div>
        <div className="space-y-1">
          <p className="text-sm font-semibold text-gray-600">Services:</p>
          <ul className="list-disc list-inside space-y-1">
            {booking.services?.map((service) => (
              <li key={service.id} className="text-sm text-gray-700">{service.name}</li>
            ))}
          </ul>
        </div>
        <div className="space-y-1 pt-2 border-t border-gray-200">
          <p className="font-semibold text-gray-700 flex items-center gap-1">
            <ArrowRightAltIcon className="text-primary-color" />
            <span>{booking.startTime?.split("T")[0]}</span>
          </p>
          <p className="text-sm text-gray-600 pl-6">
            {booking.startTime?.split("T")[1]?.substring(0, 5)} - {booking.endTime?.split("T")[1]?.substring(0, 5)}
          </p>
        </div>
      </div>
      <div className="space-y-3 flex-shrink-0 mt-4 md:mt-0">
        {booking.salon?.images?.[0] && (
          <img 
            className="h-24 w-24 md:h-28 md:w-28 rounded-lg object-cover shadow-md" 
            src={booking.salon.images[0]} 
            alt={booking.salon.name} 
          />
        )}
        <p className="text-center font-bold text-lg text-primary-color">{formatCurrency(booking.totalPrice)}</p>
        <Button
          onClick={() => navigate(`/receipt/${booking.id}`)}
          color="primary"
          fullWidth
          variant="outlined"
          startIcon={<ReceiptIcon />}
          className="transition-smooth mb-2"
        >
          View Receipt
        </Button>
        <Button
          onClick={handleCancelBooking}
          color="error"
          fullWidth
          variant={booking.status === "CANCELLED" ? "contained" : "outlined"}
          disabled={booking.status === "CANCELLED"}
          className="transition-smooth"
        >
          {booking.status === "CANCELLED" ? "Cancelled" : "Cancel Booking"}
        </Button>
      </div>
    </div>
  );
};

export default BookingCard;
