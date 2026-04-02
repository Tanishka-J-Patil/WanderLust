// mvc->module,view,controller

const Listing=require("../models/listing");


const mbxGeocoding = require('@mapbox/mapbox-sdk/services/geocoding');
const mapToken=process.env.MAP_TOKEN;
const geocodingClient = mbxGeocoding({ accessToken: mapToken });



// render all listings
module.exports.index=async(req,res)=>{
    let {category,search}=req.query;
    let all_Listing;
    // if(category){
    //     all_Listing=await Listing.find({category:category});
    // }else{
    //     all_Listing=await Listing.find({});
    // }
    // // const all_*Listing=await Listing.find({});
    // res.render("./listings/index.ejs",{all_Listing,currentCategory:category || "trending"});

    if(search){
        all_Listing=await Listing.find({
            $or:[
                {title:{$regex:search,$options:"i"}},
                {location:{$regex:search,$options:"i"}},
                {country:{$regex:search,$options:"i"}},
            ]
        });
    }else if(category){
        all_Listing=await Listing.find({category:category});
    }else{
        all_Listing=await Listing.find({});
    }
    res.render("./listings/index.ejs",{
        all_Listing,
        currentCategory:category || "trending"
    });
};


module.exports.renderNewform=(req,res)=>{//app.js treat new as id because this route is after the above idwrite above always 
    res.render("./listings/new.ejs");
};

module.exports.showListings=async(req,res)=>{
    let{id}=req.params;//extract id
    const listing=await Listing.findById(id)
    .populate({
        path:"reviews",
        populate:{
            path:"author",//for each review there will be a author
            // and print it at show.ejs at card title
    },
    })
    .populate("owner");
    //complete data comes
    console.log("OWNER:", listing.owner);
    if(!listing){
        req.flash("error","Listingyou are requested for does not exist");
        return res.redirect("/listings");
    }
    console.log(listing);
    res.render("./listings/show.ejs",{listing});
};

module.exports.createListings=async(req,res,next)=>
        {
    // try{
        // let{title,description,image,price,country,location}=req.body;-->extracting variables
        // if(!req.body.listing){
        //     throw new ExpressError(400,"Send valid data for listing");
        // }
//    let listing=req.body.listing;
//    console.log(listing);//js object coming on terminal

// for many models  we cant  write this way for many models and take more effort
// const newListings=new Listing (req.body.listing);
// if(!newListings.title){
//     throw new ExpressError(400,"Title is missing");
// }
// if(!newListings.description){
//     throw new ExpressError(400,"Description is missing");
// }
// if(!newListings.location){
//     throw new ExpressError(400,"Location is missing");
// }
// instead of above we use joi
// let result=listingSchema.validate(req.body.listing);//validation of schema
// console.log(result);
// if(result.error) {
//         throw new ExpressError(400, result.error);
        // if in listing we don't add country then it give error which is from joi

    // }
    
    // if(!req.body.listing.image || !req.body.listing.image.url || req.body.listing.image.url.trim() === "") {
    //     req.body.listing.image = {
    //         url: "https://images.unsplash.com/photo-1508261303786-7e4d87016854?auto=format&fit=crop&w=800&q=60"
    //     };
    // }
   //  convert into model instance
// const newListings=new Listing (req.body.listing);
// await newListings.save();
// res.redirect("/listings");
// Take the data from the form, create a new listing in the database, save it, and then go back to the listings page."
    // }catch(err){
    //     next(err);


//  if (
//     !req.body.listing.image ||
//     !req.body.listing.image.url ||
//     req.body.listing.image.url.trim() === ""
//   ) {
//     req.body.listing.image = {
//       url: "https://images.unsplash.com/photo-1508261303786-7e4d87016854?auto=format&fit=crop&w=800&q=60"
//     };
//   }

//   const newListing = new Listing(req.body.listing)       ;
// //   console.log(   req.user);
//   newListing.owner=req.user._id;
//   await newListing.save();
//   req.flash("success","New Listing created !");
//   res.redirect("/listings");


        let response=await geocodingClient
        .forwardGeocode({
        query: req.body.listing.location,
        limit: 1
        })
        .send();

        // console.log(response.body.features[0].geometry);
        // res.send("done!");


        // save link in mongo
        let url=req.file.path;
        let filename=req.file.filename;
        // console.log(url,"... ",filename);
        
    const newListing = new Listing(req.body.listing);

    // if (req.file) {
    //     newListing.image = {
    //         url: req.file.path,
    //         filename: req.file.filename
    //     };
    // }

    newListing.owner = req.user._id;
    newListing.image={url,filename};

    newListing.geometry=response.body.features[0].geometry
    let savedListing=await newListing.save();
    console.log(savedListing);

    req.flash("success", "New Listing Created!");
    res.redirect("/listings");
    };


module.exports.renderEditForm=async(req,res)=>{
    let{id}=req.params;//extract id
    const listing=await Listing.findById(id);
    if(!listing){
         req.flash("error","Listingyou are requested for does not exist");
          res.redirect("/listings");
    }
    let originalImageUrl=listing.image.url;
    originalImageUrl=originalImageUrl.replace("/upload","/upload/c_fill,h_300,h_250")
    res.render("listings/edit.ejs",{listing,originalImageUrl});
};

module.exports.updateListings=async(req,res)=>{
     
    // if(!req.body.listing){
    //         throw new ExpressError(400,"Send valid data for listing");
    //     }
    let {id}=req.params;
     let listing=await Listing.findByIdAndUpdate(id,
        {...req.body.listing },
        // {new:true,runValidators:true}
    );

        // at edit time we can update with new file
        if(typeof req.file !=="undefined"){
      // save link in mongo
        let url=req.file.path;
        let filename=req.file.filename;
        listing.image={url,filename};
        await listing.save();
        }
     

    // to update image
    req.flash("success","Listing updated !");
    res.redirect(`/listings/${id}`);//redirect on show route
};


module.exports.destroyListing=async(req,res)=>{
    let{id}=req.params;
    let deletedListing=await Listing.findByIdAndDelete(id);
    console.log(deletedListing);
    req.flash("success","Listing deleted !");
    res.redirect("/listings");
};