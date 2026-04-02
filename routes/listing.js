
const express=require("express");
const router=express.Router();
const wrapAsync=require("../utils/wrapAsync.js");
const ExpressError=require("../utils/ExpressError.js");
const {listingSchema,reviewSchema}=require("../schema.js");
const Listing=require("../models/listing.js");//model
const {isLoggedIn,isOwner}=require("../middleware.js");

const listingController=require("../controllers/listing.js");
const multer  = require("multer");//parsing form data we use multer

const {storage}=require("../CloudConfig.js");

// const upload = multer({ dest: 'uploads/' });
const upload = multer({ storage});//then multer by default store in cloudinary storage

// take files from form and automatically areate upload folder and put in that

// validation listing schema for middleware
const validateListing=(req,res,next)=>{

    let {error}=listingSchema.validate(req.body);//validation of schema
    if(error) {
    let errMsg=error.details.map((el)=>el.message).join(",")
    throw new ExpressError(400, errMsg);
    }
        next();
    


    // chatgpt

    // if (!req.body.listing) {
    //     throw new ExpressError(400, "Listing data missing");
    // }

    // let { error } = listingSchema.validate(req.body.listing);

    // if (error) {
    //     let errMsg = error.details.map((el) => el.message).join(",");
    //     throw new ExpressError(400, errMsg);
    // }

    // next();

};

router
.route("/")
.get(wrapAsync(listingController.index))//index route
.post(//post route
    isLoggedIn,
    // validateListing,//it is middleware
    upload.single("image"),
    validateListing,
    wrapAsync(listingController.createListings));

// .post(
    // isLoggedIn,
    // upload.single('image'),
    // validateListing,
// (req,res)=>{
//     res.send((req.file));
// }
// wrapAsync(listingController.createListings)
// );

// new Route
router.get("/new",isLoggedIn,
    listingController.renderNewform);

    
router
.route("/:id")
.get(wrapAsync(listingController.showListings))//show route
.put(//update route
    isLoggedIn,
    isOwner,
    upload.single("listing[image]"),
    validateListing,
    wrapAsync(listingController.updateListings))
.delete(
    isLoggedIn,
    isOwner,
    wrapAsync(listingController.destroyListing));




// // Index Route
// router.get("/",wrapAsync(listingController.index));


// Show Route
// router.get("/:id",
//     wrapAsync(listingController.showListings));

// Create Route
// router.post(
//     "/",
//     isLoggedIn,
//     validateListing,//it is middleware
//     wrapAsync(listingController.createListings) );

// Edit route
router.get("/:id/edit",
    isLoggedIn,
    isOwner,
    wrapAsync(listingController.renderEditForm));

// update route
// router.put("/:id",
//     isLoggedIn,
//     isOwner,
//     validateListing,
//     wrapAsync(listingController.updateListings));


// delete route
// router.delete("/:id",
//     isLoggedIn,
//     isOwner,
//     wrapAsync(listingController.destroyListing));


module.exports=router;