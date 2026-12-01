const Listing=require("./models/listing");
const Review=require("./models/review");
const ExpressError=require("./utils/ExpressError.js");
const {listingSchema,reviewSchema}=require("./schema.js");


module.exports.isLoggedIn=(req,res,next)=>{
    // // console.log(req.user);
    // //console.log(req);
   
    if(!req.isAuthenticated()){//if not authenticated
        console.log(req.path,"..",req.originalUrl); 
        // if we want to edit listing but not login then after login go edit page not listings page
        // redirect to above url 
        req.session.redirectUrl=req.originalUrl;
        req.flash("error","you must be logged in to create listing!");
        return res.redirect("/login");
    }
    next();


}

module.exports.isAdmin=(req,res,next)=>{
    if(!req.isAuthenticated()){
        req.session.redirectUrl=req.originalUrl;
        req.flash("error","Please log in to access the admin area.");
        return res.redirect("/login");
    }
    if(req.user.role!=="admin"){
        req.flash("error","You do not have permission to access the admin area.");
        return res.redirect("/listings");
    }
    next();
};


// add in new route and edit route
module.exports.saveRedirectUrl=(req,res,next)=>{
    if(req.session.redirectUrl){
        res.locals.redirectUrl=req.session.redirectUrl;
    }
    next();
};

module.exports.isOwner=async(req,res,next)=>{
    let{id}=req.params;
    let listing=await Listing.findById(id);
    if(!listing){
        req.flash("error","Listing you requested for does not exist!");
        return res.redirect("/listings");
    }
    if(!listing.owner.equals(req.user._id)){
        req.flash("error","You are not the owner of this listing");
        return res.redirect(`/listings/${id}`);
    }
    next();
}

// validation review schema for middleware
module.exports.validateReview=(req,res,next)=>{
    let {error}=reviewSchema.validate(req.body);//validation of schema
    if(error) {
    let errMsg=error.details.map((el)=>el.message).join(",")
    throw new ExpressError(400, errMsg);
    }
        next();
};


module.exports.isReviewAuthor=async(req,res,next)=>{
    let{id,reviewId}=req.params;
    let review=await Review.findById(reviewId);
    if(!review.author.equals(res.locals.currUser._id)){
        req.flash("error","You are not the author of this review");
        return res.redirect(`/listings/${id}`);
    }
    next();
}