
const express=require("express");
const router=express.Router();
const wrapAsync=require("../utils/wrapAsync.js");
const ExpressError=require("../utils/ExpressError.js");
const {listingSchema,reviewSchema,aiSearchSchema}=require("../schema.js");
const Listing=require("../models/listing.js");//model
const {isLoggedIn,isOwner}=require("../middleware.js");

const listingController=require("../controllers/listing.js");
const hostAIController=require("../controllers/hostAi.js");
const multer  = require("multer");//parsing form data we use multer

const {storage}=require("../CloudConfig.js");

// const upload = multer({ dest: 'uploads/' });
const listingUpload=multer({
    storage,
    limits:{files:9,fileSize:10*1024*1024},
});
const createListingImages=listingUpload.fields([
    {name:"image",maxCount:1},
    {name:"images",maxCount:8},
]);
const requireCoverImage=(req,res,next)=>{
    if(!req.files?.image?.[0]){
        return next(new ExpressError(400,"A cover photo is required."));
    }
    next();
};
const updateListingImages=listingUpload.fields([
    {name:"listing[image]",maxCount:1},
    {name:"listing[images]",maxCount:8},
]);
const aiSearchUpload=multer({
    storage:multer.memoryStorage(),
    limits:{fileSize:5*1024*1024,files:1},
    fileFilter(req,file,callback){
        if(!["image/jpeg","image/png","image/webp"].includes(file.mimetype)){
            return callback(new ExpressError(415,"Reference images must be JPEG, PNG, or WebP."));
        }
        callback(null,true);
    },
});
const hostAICheckUpload=multer({
    storage:multer.memoryStorage(),
    limits:{fileSize:5*1024*1024,files:9},
    fileFilter(req,file,callback){
        if(!file.mimetype || !file.mimetype.startsWith("image/")){
            return callback(new ExpressError(415,"AI listing checks accept image files only."));
        }
        callback(null,true);
    },
}).fields([
    {name:"image",maxCount:1},
    {name:"images",maxCount:8},
    {name:"listing[image]",maxCount:1},
    {name:"listing[images]",maxCount:8},
]);

const handleAiSearchImage=(req,res,next)=>{
    aiSearchUpload.single("referenceImage")(req,res,(error)=>{
        if(error instanceof multer.MulterError && error.code==="LIMIT_FILE_SIZE"){
            return next(new ExpressError(413,"Reference images must be 5 MB or smaller."));
        }
        next(error);
    });
};
const handleHostAICheckImages=(req,res,next)=>{
    hostAICheckUpload(req,res,(error)=>{
        if(error instanceof multer.MulterError && error.code==="LIMIT_FILE_SIZE"){
            return next(new ExpressError(413,"AI check images must be 5 MB or smaller."));
        }
        next(error);
    });
};

const validateAiSearch=(req,res,next)=>{
    const {error,value}=aiSearchSchema.validate(req.body);
    if(error){
        const errMsg=error.details.map((detail)=>detail.message).join(", ");
        throw new ExpressError(400,errMsg);
    }
    req.body=value;
    next();
};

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
    createListingImages,
    requireCoverImage,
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

router.post(
    "/ai-search",
    handleAiSearchImage,
    validateAiSearch,
    wrapAsync(listingController.aiSearch)
);

router.post(
    "/ai-check",
    isLoggedIn,
    handleHostAICheckImages,
    wrapAsync(hostAIController.checkListing)
);

router.post(
    "/:id/ai-check",
    isLoggedIn,
    isOwner,
    handleHostAICheckImages,
    wrapAsync(hostAIController.checkListing)
);

    
router
.route("/:id")
.get(wrapAsync(listingController.showListings))//show route
.put(//update route
    isLoggedIn,
    isOwner,
    updateListingImages,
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