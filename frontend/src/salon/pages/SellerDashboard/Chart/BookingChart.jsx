import React, { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { fetchBookings, fetchEarnings } from "../../../../Redux/Chart/action";
import {
  Line,
  LineChart,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { Backdrop, CircularProgress } from "@mui/material";
// import { LineChart, Line } from 'recharts';
const BookingCharts = () => {
  const dispatch = useDispatch();
  const chart = useSelector((store) => store.chart);
  
  // Debug logging
  console.log("BookingCharts - chart state:", chart);
  console.log("BookingCharts - bookings state:", chart.bookings);
  
  useEffect(() => {
    console.log("BookingCharts - dispatching fetchBookings");
    dispatch(fetchBookings(localStorage.getItem("jwt")));
  }, [dispatch]);

  if (chart.bookings.loading) {
    return (
      <Backdrop
        sx={(theme) => ({ color: "#fff", zIndex: theme.zIndex.drawer + 1 })}
        open={true}
        // onClick={handleClose}
      >
        <CircularProgress color="inherit" />
      </Backdrop>
    );
  }

  if (chart.bookings.error) {
    return (
      <div className="h-[40vh] w-full flex items-center justify-center">
        <p className="text-red-500">Error loading bookings data: {chart.bookings.error}</p>
      </div>
    );
  }

  console.log("-------- bookings data", chart.bookings?.data);
  console.log("-------- bookings data type:", typeof chart.bookings?.data);
  console.log("-------- bookings data length:", chart.bookings?.data?.length);
  
  // Check if data exists and is an array
  if (!chart.bookings?.data || !Array.isArray(chart.bookings.data) || chart.bookings.data.length === 0) {
    return (
      <div className="h-[40vh] w-full flex items-center justify-center">
        <p className="text-gray-500">No bookings data available</p>
        <p className="text-xs text-gray-400 mt-2">
          Data: {JSON.stringify(chart.bookings?.data)}
        </p>
      </div>
    );
  }

  return (
    <div className=" h-[40vh] w-full">
      <ResponsiveContainer width="100%" h="100%">
        <LineChart data={chart.bookings.data}>
          <Line type="monotone" dataKey="count" stroke="#067c06" />
          <XAxis dataKey="daily" />
          <YAxis />
          <Tooltip />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
};

export default BookingCharts;
