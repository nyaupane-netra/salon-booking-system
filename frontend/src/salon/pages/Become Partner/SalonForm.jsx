import {
  Button,
  CircularProgress,
  Step,
  StepLabel,
  Stepper,
} from "@mui/material";
import React, { useState } from "react";

import { useFormik } from "formik";
import * as Yup from "yup";
import BecomePartnerFormStep1 from "./BecomePartnerFormStep1";
import BecomePartnerFormStep2 from "./BecomePartnerFormStep3";
import BecomePartnerFormStep3 from "./BecomePartnerFormStep2";
import { useDispatch } from "react-redux";
import { createSalon } from "../../../Redux/Salon/action";
import { useNavigate } from "react-router-dom";

const steps = ["Owner Details", "Salon Details", "Salon Address"];

const SalonForm = () => {
  const [activeStep, setActiveStep] = useState(0);
  const dispatch=useDispatch();
  const navigate=useNavigate();

  const handleStep = (value) => {
    setActiveStep(activeStep + value);
  };


  const formik = useFormik({
    initialValues: {
      email: "",
      fullName: "",
      password: "",
      
      salonAddress: {
        phoneNumber: "",
        pincode: "",
        address: "",
        city: "",
        state: "",
        email: "",
      },
      salonDetails: {
        name: "",
        openTime: "",
        closeTime: "",
        images:[]
      },
    },
    // validationSchema: FormSchema,
    onSubmit: (values) => {
      console.log("Form values:", values);
      console.log("Open time value:", values.salonDetails.openTime);
      console.log("Close time value:", values.salonDetails.closeTime);
     
      // Validate time fields
      if (!values.salonDetails.openTime || !values.salonDetails.closeTime) {
        alert("Please select both Open Time and Close Time");
        return;
      }
      
      const openTime = getLocalTime(values.salonDetails.openTime);
      const closeTime = getLocalTime(values.salonDetails.closeTime);
      
      console.log("Formatted openTime:", openTime);
      console.log("Formatted closeTime:", closeTime);

      const ownerDetails={
        fullName:values.fullName,
        email: values.email,
        password: values.password,
        phone: values.salonAddress?.phoneNumber || "", // Get phone from salon address
        role:"SALON_OWNER", // Backend expects SALON_OWNER enum value
        username:values.email.split("@")[0]
      }
      
      // Validate required fields before submission
      if (!ownerDetails.phone) {
        alert("Please provide a phone number in the Salon Address step");
        return;
      }

      // Prepare salon details with required fields
      const salonDetails = {
        name: values.salonDetails.name,
        address: values.salonAddress.address,
        phoneNumber: values.salonAddress.phoneNumber,
        email: values.salonAddress.email || values.email, // Fallback to owner email if salon email not provided
        city: values.salonAddress.city,
        openTime: openTime,
        closeTime: closeTime,
        images: values.salonDetails.images || [], // Ensure images is always an array
        // Backend sets these automatically, but including for clarity
        isOpen: true,
        homeService: true,
        active: true
      }
      
      // Validate required fields
      if (!salonDetails.name || !salonDetails.address || !salonDetails.phoneNumber || 
          !salonDetails.email || !salonDetails.city || !openTime || !closeTime) {
        alert("Please fill all required fields: Salon Name, Address, Phone, Email, City, Open Time, and Close Time");
        return;
      }

      dispatch(createSalon({ownerDetails,salonDetails,navigate}))

      console.log("ownerDetails: ",  ownerDetails)
      console.log("salonDetails: ",  salonDetails)

    },
  });

  const handleOtpChange = (otpValue) => {
    formik.setFieldValue("salonDetails.openTime", otpValue);
  };

  const handleSubmit = () => {
    //submit form data to server
    formik.handleSubmit();
    console.log("Form Submitted");
  };

  const getLocalTime=(time)=>{
    let hour = time?.$H;
    let minute = time.$m;
    let second = time.$s;

    const localTime = `${String(hour).padStart(2, "0")}:${String(
      minute
    ).padStart(2, "0")}:${String(second).padStart(2, "0")}`;
    return localTime;
  }

  return (
    <div className="w-full">
      <Stepper activeStep={activeStep} alternativeLabel>
        {steps.map((label) => (
          <Step key={label}>
            <StepLabel>{label}</StepLabel>
          </Step>
        ))}
      </Stepper>
      <div className="mt-20 space-y-10">
        <div>
          {activeStep === 0 ? (
            <BecomePartnerFormStep1 formik={formik} />
          ) : activeStep === 1 ? (
            <BecomePartnerFormStep3 formik={formik} />
          ) : (
            <BecomePartnerFormStep2 formik={formik} />
            // <div>setp 2</div>
          )}
        </div>

        <div className="flex items-center justify-between ">
          <Button
            disabled={activeStep === 0}
            onClick={() => handleStep(-1)}
            variant="contained"
          >
            Back
          </Button>
          <Button
            disabled={false}
            onClick={
              activeStep === steps.length - 1
                ? handleSubmit
                : () => handleStep(1)
            }
            variant="contained"
          >
            {activeStep === steps.length - 1 ? (
              false ? (
                <CircularProgress
                  size="small"
                  sx={{ width: "27px", height: "27px" }}
                />
              ) : (
                "create account"
              )
            ) : (
              "Continue"
            )}
          </Button>
        </div>
      </div>{" "}
    </div>
  );
};

export default SalonForm;
