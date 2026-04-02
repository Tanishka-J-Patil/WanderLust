const Listing=require("../models/listing.js");
const Review=require("../models/review.js");


module.exports.createReview=async(req,res)=>{
    // console.log(req.params.id);
    let listing=await Listing.findById(req.params.id);
    let newReview=new Review(req.body.review);
    newReview.author=req.user._id;
    // console.log(newReview);
    listing.reviews.push(newReview);

    await newReview.save();
    await listing.save();

    // console.log("new review save");
    // res.send("new review saved");
    req.flash("success","New review created !");
    res.redirect(`/listings/${listing._id}`);
};

module.exports.destroyReview=async(req,res)=>{
    let{id,reviewId}=req.params;
    await Listing.findByIdAndUpdate(id,{$pull:{reviews:reviewId}});//to delete from listing's review array
    // id is used to redirect back to that listing
    // reviewId is used to find & delete the correct review
    await Review.findByIdAndDelete(reviewId);
    req.flash("success","review Deleted !");
    res.redirect(`/listings/${id}`);
};