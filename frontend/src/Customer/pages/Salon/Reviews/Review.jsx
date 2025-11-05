import React, { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { fetchReviews } from "../../../../Redux/Review/action";
import ReviewCard from "./ReviewCard";
import { Divider } from "@mui/material";
import RatingCard from "./RatingCard";

const Review = ({ salonId }) => {
  const dispatch = useDispatch();
  const review = useSelector((store) => store.review);

  useEffect(() => {
    
    if (salonId) {
      dispatch(fetchReviews({ salonId: salonId, jwt: localStorage.getItem("jwt") }));
    }
  }, [salonId]);
  return  <div className='pt-10 flex flex-col lg:flex-row gap-20'>
  <section className='w-full md:w-1/2 lg:w-[40%] space-y-2'>
  <h1 className="font-semibold text-lg pb-4">
          Review & Ratings
      </h1>

     <RatingCard/>
  </section>
  <section className="w-full md:w-1/2 lg:w-[60%]">
  
      <div className='mt-10'>
          <div className="space-y-5">
              {review.reviews.map((item, i) => (
                  <div key={item.id || i} className='space-y-5'>
                      <ReviewCard item={item} />
                      {review.reviews.length - 1 !== i && <Divider />}
                  </div>
              ))}
          </div>
      </div>



  </section>
</div>
};

export default Review;
