import React, { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { fetchEarnings } from "../../../../Redux/Chart/action";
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
const data = [{ name: "Page A", uv: 400, pv: 2400, amt: 2400 }];
const EarningCharts = () => {
  const dispatch = useDispatch();
  const chart = useSelector((store) => store.chart);
  useEffect(() => {
    dispatch(fetchEarnings(localStorage.getItem("jwt")));
  }, []);

  if (chart.earnings.loading) {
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

  if (chart.earnings.error) {
    return (
      <div className="h-[40vh] w-full flex items-center justify-center">
        <p className="text-red-500">Error loading earnings data: {chart.earnings.error}</p>
      </div>
    );
  }

  console.log("earnings data -------- ", chart.earnings?.data);
  
  // Check if data exists and is an array
  if (!chart.earnings?.data || !Array.isArray(chart.earnings.data) || chart.earnings.data.length === 0) {
    return (
      <div className="h-[40vh] w-full flex items-center justify-center">
        <p className="text-gray-500">No earnings data available</p>
      </div>
    );
  }

  return (
    <div className=" h-[40vh] w-full">
      <ResponsiveContainer width="100%" h="100%">
        <LineChart data={chart.earnings.data}>
          <Line type="monotone" dataKey="earnings" stroke="#067c06" />
          <XAxis dataKey="daily" />
          <YAxis />
          <Tooltip />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
};

export default EarningCharts;
