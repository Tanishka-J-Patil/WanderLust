const express=require("express");
const router=express.Router({mergeParams:true});
const wrapAsync=require("../utils/wrapAsync.js");
const ExpressError=require("../utils/ExpressError.js");
const Review=require("../models/review.js");//model
const {validateReview,isLoggedIn, isReviewAuthor}=require("../middleware.js");
const Listing=require("../models/listing.js");//model

const reviewController=require("../controllers/reviews.js");

// Post review Route
router.post("/",
    isLoggedIn,//the person wants to add review first check it that it is logged in or not
    validateReview,
    wrapAsync(reviewController.createReview));

// Delete  individual review route
router.delete("/:reviewId",
    isLoggedIn,
    isReviewAuthor,
    wrapAsync(reviewController.destroyReview));


module.exports=router;