import * as React from "react";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell, { tableCellClasses } from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import Paper from "@mui/material/Paper";
import { Button, IconButton, styled, Snackbar, Alert } from "@mui/material";
import formatCurrency from "../../../util/formatCurrency";

import { useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import {
  fetchSalonBookings,
  updateBookingStatus,
  updateBookingFromWebSocket,
} from "../../../Redux/Booking/action";
import useBookingWebSocket from "../../../util/useBookingWebSocket";

const StyledTableCell = styled(TableCell)(({ theme }) => ({
  [`&.${tableCellClasses.head}`]: {
    backgroundColor: theme.palette.common.black,
    color: theme.palette.common.white,
  },
  [`&.${tableCellClasses.body}`]: {
    fontSize: 14,
  },
}));

const StyledTableRow = styled(TableRow)(({ theme }) => ({
  "&:nth-of-type(odd)": {
    backgroundColor: theme.palette.action.hover,
  },
  // hide last border
  "&:last-child td, &:last-child th": {
    border: 0,
  },
}));

export default function BookingTable() {
  const salon = useSelector((store) => store.salon);
  const service = useSelector((store) => store.service);
  const booking = useSelector((store) => store.booking);
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const [notification, setNotification] = React.useState({ open: false, message: "" });

  React.useEffect(() => {
    dispatch(fetchSalonBookings({ jwt: localStorage.getItem("jwt") }));
  }, [dispatch]);

  const handleBookingUpdate = React.useCallback((bookingUpdate) => {
    dispatch(updateBookingFromWebSocket(bookingUpdate));
    setNotification({
      open: true,
      message: `Booking ${bookingUpdate.status === "CONFIRMED" ? "confirmed" : bookingUpdate.status === "CANCELLED" ? "cancelled" : "updated"}!`,
    });
  }, [dispatch]);

  const { connected } = useBookingWebSocket("salon", handleBookingUpdate);

  const handleCloseNotification = () => {
    setNotification({ ...notification, open: false });
  };

  
  const handleCancelBooking = (id) => () => {
    // const status=booking.status==="CANCELLED"?"PENDING":"CANCELLED"
    dispatch(
      updateBookingStatus({
        bookingId: id,
        status: "CANCELLED",
        jwt: localStorage.getItem("jwt"),
      })
    );
  };

  return (
    <>
      <div className="flex items-center justify-between pb-5">
        <h1 className="font-bold text-xl">Bookings</h1>
        {connected && (
          <div className="flex items-center gap-2 text-sm text-green-600">
            <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
            <span>Live updates</span>
          </div>
        )}
      </div>

      <TableContainer component={Paper} className="animate-fade-in">
        <Table sx={{ minWidth: 700 }} aria-label="customized table">
          <TableHead>
            <TableRow>
              <StyledTableCell>Services</StyledTableCell>
              <StyledTableCell>Time & Date</StyledTableCell>
              <StyledTableCell>PRICE</StyledTableCell>
              <StyledTableCell>Customer</StyledTableCell>
              <StyledTableCell>
                Status
              </StyledTableCell>
              <StyledTableCell align="right">Cancel</StyledTableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {booking.bookings && booking.bookings.length > 0 ? (
              booking.bookings.map((item, index) => (
              <StyledTableRow 
                key={item.id}
                className="animate-slide-up"
                style={{ animationDelay: `${index * 0.1}s` }}
              >
                <StyledTableCell component="th" scope="row">
                  <ul className="space-y-2">
                    {item.services && item.services.length > 0 ? (
                      item.services.map((service) => (
                        <li key={service.id}>{service.name}</li>
                      ))
                    ) : (
                      <li>No services</li>
                    )}
                  </ul>
                </StyledTableCell>

                <StyledTableCell className="space-y-2">
                  
                  <p> Date : {item.startTime?.split("T")[0]}</p>
                  <p> Time : {item.startTime?.split("T")[1]}</p>
                </StyledTableCell>
                <StyledTableCell>{formatCurrency(item.totalPrice)}</StyledTableCell>
                <StyledTableCell className="space-y-2">
                  <p>Full Name : {item.customer?.fullName || 'N/A'}</p>
                  <p>Email : {item.customer?.email || 'N/A'}</p>
                </StyledTableCell>
                <StyledTableCell >
                  <p className={`${item.status=="CONFIRMED"?"text-green-500":item.status=="PENDING"?"text-blue-500":"text-red-500"} `}>{item.status}</p>
                  </StyledTableCell>
                <StyledTableCell align="right">
                  <Button
                  onClick={handleCancelBooking(item.id)}
                  disabled={item.status === "CANCELLED"}
                    color="error"
                    variant={
                      item.status === "CANCELLED" ? "contained" : "outlined"
                    }
                  >
                    {item.status === "CANCELLED" ? "CANCELLED" : "Cancel"}
                  </Button>
                </StyledTableCell>
              </StyledTableRow>
              ))
            ) : (
              <StyledTableRow>
                <StyledTableCell colSpan={6} align="center">
                  No bookings available
                </StyledTableCell>
              </StyledTableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>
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
    </>
  );
}
