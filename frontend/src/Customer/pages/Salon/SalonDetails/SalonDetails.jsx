import React, { useEffect, useState } from "react";
import ServiceCard from "./ServiceCard";
import {
  Box,
  Button,
  Divider,
  IconButton,
  Modal,
  Typography,
} from "@mui/material";

import { useDispatch, useSelector } from "react-redux";
import { fetchServicesBySalonId } from "../../../../Redux/Salon Services/action";
import { useParams, useNavigate } from "react-router-dom";
import { fetchSalonById } from "../../../../Redux/Salon/action";
import { getCategoriesBySalon } from "../../../../Redux/Category/action";

import SalonDetail from "./SalonDetail";
import SalonServiceDetails from "./SalonServiceDetails";
import CreateReviewForm from "../Reviews/CreateReviewForm";
import Review from "../Reviews/Review";
import { fetchBookedSlots } from "../../../../Redux/Booking/action";

const tabs = [{ name: "All Services" }, { name: "Reviews" },{name:"Create Review"}];

const SalonDetails = () => {
  const [activeTab, setActiveTab] = useState(tabs[0]);

  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { id } = useParams();

  // Debug logging
  console.log("SalonDetails - id from useParams:", id);
  console.log("SalonDetails - id type:", typeof id);

  React.useEffect(() => {
    console.log("SalonDetails useEffect - id:", id);
    if (id && id !== 'null' && id !== 'undefined') {
      dispatch(fetchSalonById(id));
      dispatch(
        getCategoriesBySalon({
          salonId: id,
          jwt: localStorage.getItem("jwt"),
        })
      );
    } else if (id === null || id === undefined) {
      // Only log error, don't redirect immediately (might be StrictMode double-render)
      console.warn("SalonDetails - Salon ID not found in route params");
    }
  }, [id, dispatch]);

  const handleActiveTab = (tab) => () => {
    setActiveTab(tab);
  };

  return (
    <div className="px-5 lg:px-20">
      <SalonDetail />
      <div className="space-y-5">
        <div className="flex gap-2">
          {tabs.map((tab) => (
            <Button
              key={tab.name}
            // color="secondary"
              onClick={handleActiveTab(tab)}
              variant={tab.name === activeTab?.name ? "contained" : "outlined"}
            >
              {tab.name}
            </Button>
          ))}
        </div>
        <Divider />
        
      </div>
      <div>
          {activeTab?.name==="Create Review"?
          <div className="flex justify-center ">
            {id && id !== 'null' ? <CreateReviewForm salonId={id}/> : <div className="text-center text-red-500 py-8">Invalid Salon ID</div>}
          </div>:activeTab.name==="Reviews"?<div>
            {id && id !== 'null' ? <Review salonId={id}/> : <div className="text-center text-red-500 py-8">Invalid Salon ID</div>}
          </div>:id && id !== 'null' ? <SalonServiceDetails salonId={id}/> : <div className="text-center text-red-500 py-8">Invalid Salon ID</div>}
        </div>
      
    </div>
  );
};

export default SalonDetails;
