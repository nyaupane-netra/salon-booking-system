import React, { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import {
  createBooking,
  fetchBookedSlots,
  fetchCustomerBookings,
} from "../../../../Redux/Booking/action";
import CategoryCard from "./CategoryCard";
import ServiceCard from "./ServiceCard";
import { Alert, Button, Divider, Modal, Snackbar } from "@mui/material";
import { isServiceSelected } from "../../../../util/isServiceSelected";
import {
  ArrowRight,
  RemoveShoppingCart,
  ShoppingCart,
} from "@mui/icons-material";
import SelectedServiceList from "./SelectedServiceList";
import { DateTimePicker, LocalizationProvider } from "@mui/x-date-pickers";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import { fetchServicesBySalonId } from "../../../../Redux/Salon Services/action";
import { getTodayDate } from "../../../../util/getTodayDate";
// import { getTodayDate } from "@mui/x-date-pickers/internals";

const SalonServiceDetails = ({ salonId }) => {
  const salon = useSelector((store) => store.salon);
  const service = useSelector((store) => store.service);
  const category = useSelector((store) => store.category);
  const booking = useSelector((store) => store.booking);
    const handleCloseSnackbar = () => setSnackbarOpen(false);
    const [snackbarOpen, setSnackbarOpen] = useState(false);

  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [bookingData, setBookingData] = useState({
    services: [],
    time: null,
  });
  const [open, setOpen] = React.useState(false);
  const handleOpenModal = () => setOpen(true);
  const handleCloseModal = () => setOpen(false);

  const handleSelectService = (service) => {
    setBookingData((prev) => ({
      ...prev,
      services: [...prev.services, service],
    }));
  };

  const handleRemoveService = (id) => {
    setBookingData((prev) => ({
      ...prev,
      services: prev.services.filter((service) => service.id !== id),
    }));
  };

  const handleSelectCategory = (id) => () => {
    setSelectedCategory(id);
  };

  const handleBooking = () => {
    if (!bookingData.time) {
      alert("Please select a date and time for your booking");
      return;
    }
    
    if (bookingData.services.length === 0) {
      alert("Please select at least one service");
      return;
    }

    const serviceIds = bookingData.services.map((service) => service.id);
    
    // Format the time to ISO 8601 format that Spring Boot can parse
    // Spring Boot expects "YYYY-MM-DDTHH:mm:ss" format for LocalDateTime
    let formattedStartTime = bookingData.time;
    
    // Ensure it's in the correct format
    if (!formattedStartTime.includes('T')) {
      formattedStartTime = `${formattedStartTime}T00:00:00`;
    }
    
    // Remove any milliseconds if present (format: YYYY-MM-DDTHH:mm:ss.SSS)
    if (formattedStartTime.includes('.') && formattedStartTime.includes('T')) {
      const [dateTimePart] = formattedStartTime.split('.');
      formattedStartTime = dateTimePart;
    }
    
    // Remove timezone info if present (Z, +HH:mm, -HH:mm at the end)
    if (formattedStartTime.endsWith('Z')) {
      formattedStartTime = formattedStartTime.slice(0, -1);
    } else {
      // Remove timezone offset like +05:30 or -05:00 (but keep date separators)
      const timezoneMatch = formattedStartTime.match(/([+-]\d{2}:\d{2})$/);
      if (timezoneMatch) {
        formattedStartTime = formattedStartTime.replace(timezoneMatch[0], '');
      }
    }
    
    // Ensure seconds are included (format should be YYYY-MM-DDTHH:mm:ss)
    if (formattedStartTime.match(/T\d{2}:\d{2}$/)) {
      formattedStartTime += ':00';
    }

    const bookingPayload = { 
      serviceIds, 
      startTime: formattedStartTime 
    };
    
    // Calculate total price from selected services
    // Prices are stored in dollars, need to convert to cents for Stripe
    const totalPriceInDollars = bookingData.services.reduce((sum, service) => {
      const servicePrice = service.price || 0;
      console.log(`Service: ${service.name}, Price (dollars): ${servicePrice}`);
      return sum + servicePrice;
    }, 0);
    
    // Convert to cents for Stripe (multiply by 100)
    const totalPrice = Math.round(totalPriceInDollars * 100);
    
    console.log("Calculated total price (dollars):", totalPriceInDollars);
    console.log("Calculated total price (cents):", totalPrice);
    console.log("Selected services:", bookingData.services);
    
    // Create booking preview data for payment page
    const bookingPreview = {
      services: bookingData.services,
      salon: salon.salon,
      startTime: formattedStartTime,
      totalPrice: totalPrice,
    };
    
    console.log("Sending booking request:", bookingPayload);
    console.log("Booking preview for payment:", bookingPreview);
    
    dispatch(
      createBooking({
        bookingData: bookingPayload,
        salonId: salonId,
        jwt: localStorage.getItem("jwt"),
        navigate: navigate,
        bookingPreview: bookingPreview
      })
    );
    handleCloseModal();
  };
  useEffect(() => {
    dispatch(
      fetchBookedSlots({
        salonId: salonId,
        date: bookingData.time?.split("T")[0] || getTodayDate(),
        jwt: localStorage.getItem("jwt"),
      })
    );
    console.log("booked slots ", bookingData.time?.split("T")[0] || getTodayDate)
  }, [salonId,bookingData.time]);



  useEffect(() => {
    dispatch(
      fetchServicesBySalonId({
        salonId: salonId,
        jwt: localStorage.getItem("jwt"),
        categoryId: selectedCategory,
      })
    );
  }, [salonId, selectedCategory]);

  useEffect(()=>{
    if(booking.error){
      setSnackbarOpen(true)
    }
  },[booking.error])

  return (
    <div className="lg:flex gap-5 h-[90vh] mt-10 ">
      <section className="space-y-5 border-r lg:w-[25%] pr-5">
        <CategoryCard
          selectedCategory={selectedCategory}
          handleSelectCategory={handleSelectCategory}
          item={{
            id: null,
            name: "ALL",
            image:
              "https://cdn.pixabay.com/photo/2020/05/21/11/42/hair-salon-5200393_640.jpg",
          }}
        />
        {category.categories && category.categories.length > 0 ? (
          category.categories.map((item, index) => (
            <CategoryCard
              key={item.id}
              selectedCategory={selectedCategory}
              handleSelectCategory={handleSelectCategory}
              item={item}
            />
          ))
        ) : (
          <div className="text-center text-gray-500 py-4">
            No categories available
          </div>
        )}
      </section>
      <section className="space-y-2 lg:w-[50%] px-5 lg:px-20 overflow-y-auto">
        {service.services && service.services.length > 0 ? (
          service.services.map((item) => (
            <div key={item.id} className="space-y-4">
              <ServiceCard
                onRemove={handleRemoveService}
                onSelect={handleSelectService}
                service={item}
                isSelected={isServiceSelected(bookingData.services, item.id)}
              />
              <Divider />
            </div>
          ))
        ) : (
          <div className="text-center text-gray-500 py-4">
            No services available
          </div>
        )}
      </section>
      <section className="lg:w-[25%] ">
        <div className="border rounded-md p-5">
          {bookingData.services.length ? (
            <div className="">
              <div className="flex items-center gap-2">
                <ShoppingCart sx={{ fontSize: "30px", color: "green" }} />
                <h1 className="font-thin text-sm">Selected Services</h1>
              </div>

              <SelectedServiceList
                handleRemoveService={handleRemoveService}
                services={bookingData.services}
              />

              <Button
                onClick={handleOpenModal}
                sx={{ py: ".7rem" }}
                fullWidth
                variant="contained"
              >
                Book now
              </Button>
            </div>
          ) : (
            <div className="flex flex-col gap-3 items-center justify-center">
              <RemoveShoppingCart sx={{ fontSize: "30px", color: "green" }} />
              <h1>not selected</h1>
            </div>
          )}
        </div>
      </section>
      <Modal
        open={open}
        onClose={handleCloseModal}
        aria-labelledby="modal-modal-title"
        aria-describedby="modal-modal-description"
      >
        <div className=" absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-[300px] lg:w-[600px] bg-white shadow-lg p-4 lg:flex gap-5">
          <div className="w-[50%] border-r pr-5">
            <h1 className="text-xl font-bold">Time Slot Not Available</h1>
            <ul className="mt-5 space-y-2 font-semibold">
              {booking.slots?.length>0?booking.slots.map((item) => (
                <li key={item.id}>
                  <ArrowRight /> {item.startTime?.split("T")[1]} To{" "}
                  {item.endTime?.split("T")[1]}
                </li>
              )):<div className="flex justify-center items-center">
                <h1 className="text-primary-color">All Slots Are Available</h1></div>}
            </ul>
          </div>
          <div className="space-y-5">
            <SelectedServiceList
              handleRemoveService={handleRemoveService}
              services={bookingData.services}
            />
            <LocalizationProvider fullWidth dateAdapter={AdapterDayjs}>
              <DateTimePicker
                sx={{ width: "100%" }}
                fullWidth
                onChange={(value) => {
                  if (value) {
                    const localDate = value.format("YYYY-MM-DDTHH:mm:ss");

                    console.log("Selected (Local):", localDate);

                    setBookingData((prev) => ({ ...prev, time: localDate }));
                  }
                }}
                label="Basic date time picker"
              />
            </LocalizationProvider>
            <div>
              <Button
                sx={{ py: ".7rem" }}
                fullWidth
                variant="outlined"
                onClick={handleBooking}
              >
                Book
              </Button>
            </div>
          </div>
        </div>
      </Modal>
      <Snackbar
        anchorOrigin={{ vertical: "top", horizontal: "right" }}
        open={snackbarOpen}
        autoHideDuration={6000}
        onClose={handleCloseSnackbar}
      >
        <Alert
          onClose={handleCloseSnackbar}
          severity={true ? "error" : "success"}
          variant="filled"
          sx={{ width: "100%" }}
        >
          {booking.error}
        </Alert>
      </Snackbar>
    </div>
  );
};

export default SalonServiceDetails;
