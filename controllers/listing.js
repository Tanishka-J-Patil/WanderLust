// mvc->module,view,controller

const Listing=require("../models/listing");
const ListingAI=require("../models/listingAI");
const {AIServiceError,encodeImage,encodeText}=require("../utils/aiClient");
const {
    ensureListingAI,
    extractExplicitCategory,
    extractPriceConstraints,
    findKnownDestinations,
    mapWithConcurrency,
    rankListings,
    scheduleListingAIIndex,
}=require("../utils/aiSearch");


const mbxGeocoding = require('@mapbox/mapbox-sdk/services/geocoding');
const mapToken=process.env.MAP_TOKEN;
const geocodingClient = mbxGeocoding({ accessToken: mapToken });



// render all listings
module.exports.index=async(req,res)=>{
    let {category,search}=req.query;
    let query = {};

    if(category && category !== "trending"){
        query.category = typeof category === "string" ? category.toLowerCase().trim() : category;
    }

    if(search){
        let safeSearch = typeof search === "string" ? search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") : "";
        query.$or = [
            {title:{$regex:safeSearch,$options:"i"}},
            {location:{$regex:safeSearch,$options:"i"}},
            {country:{$regex:safeSearch,$options:"i"}},
        ];
    }

    let all_Listing = await Listing.find(query);
    res.render("./listings/index.ejs",{
        all_Listing,
        currentCategory:category || "trending",
        aiCategories:Listing.schema.path("category").enumValues,
        aiSearch:null,
        searchQuery:typeof search === "string" ? search : "",
    });
};

module.exports.aiSearch=async(req,res)=>{
    const query=typeof req.body.query==="string" ? req.body.query.trim() : "";
    const referenceImage=req.file;
    const categories=Listing.schema.path("category").enumValues;
    const renderSearch=(statusCode,all_Listing,aiSearch)=>res.status(statusCode).render("./listings/index.ejs",{
        all_Listing,
        currentCategory:aiSearch.category || "trending",
        aiCategories:categories,
        aiSearch,
        searchQuery:query,
    });

    if(!query && !referenceImage){
        return renderSearch(400,[],{
            active:true,
            error:"Enter a description, upload a reference image, or provide both.",
            query,
        });
    }

    const parsedPrices=extractPriceConstraints(query);
    const formMinPrice=req.body.minPrice === "" || req.body.minPrice == null ? null : Number(req.body.minPrice);
    const formMaxPrice=req.body.maxPrice === "" || req.body.maxPrice == null ? null : Number(req.body.maxPrice);
    const minPrices=[parsedPrices.minPrice,formMinPrice].filter(Number.isFinite);
    const maxPrices=[parsedPrices.maxPrice,formMaxPrice].filter(Number.isFinite);
    const minPrice=minPrices.length ? Math.max(...minPrices) : null;
    const maxPrice=maxPrices.length ? Math.min(...maxPrices) : null;

    const queryCategory=extractExplicitCategory(query,categories);
    const selectedCategory=req.body.category || null;
    const categoryConflict=Boolean(selectedCategory && queryCategory && selectedCategory !== queryCategory);
    const category=selectedCategory || queryCategory;

    const knownLocations=await Listing.distinct("location");
    const knownCountries=await Listing.distinct("country");
    const inferredDestinations=findKnownDestinations(query,knownLocations,knownCountries);
    const destinations=[req.body.destination]
        .filter((value)=>typeof value==="string" && value.trim())
        .map((value)=>value.trim());
    if(!destinations.length && inferredDestinations.length){
        destinations.push(inferredDestinations[0]);
    }

    const hardFilters={category:category || "",destination:destinations.join(" / "),minPrice:minPrice ?? "",maxPrice:maxPrice ?? ""};
    if(categoryConflict || (minPrice !== null && maxPrice !== null && minPrice > maxPrice)){
        return renderSearch(200,[],{active:true,query,category:category || "",hardFilters});
    }

    const listingFilter={};
    if(category){
        listingFilter.category=category;
    }
    if(minPrice !== null || maxPrice !== null){
        listingFilter.price={};
        if(minPrice !== null) listingFilter.price.$gte=minPrice;
        if(maxPrice !== null) listingFilter.price.$lte=maxPrice;
    }
    if(destinations.length){
        listingFilter.$and=destinations.map((destination)=>({
            $or:[
                {location:{$regex:destination.replace(/[.*+?^${}()|[\]\\]/g,"\\$&"),$options:"i"}},
                {country:{$regex:destination.replace(/[.*+?^${}()|[\]\\]/g,"\\$&"),$options:"i"}},
            ],
        }));
    }

    const candidates=await Listing.find(listingFilter).lean();
    if(!candidates.length){
        return renderSearch(200,[],{active:true,query,category:category || "",hardFilters});
    }

    try{
        const [textEmbedding,imageEmbedding,features]=await Promise.all([
            query ? encodeText(query) : null,
            referenceImage ? encodeImage(referenceImage) : null,
            mapWithConcurrency(candidates,2,(listing)=>ensureListingAI(listing)),
        ]);
        const featuresById=new Map(features.map((feature)=>[String(feature.listingId),feature]));
        const ranked=rankListings({
            listings:candidates,
            featuresById,
            textEmbedding,
            imageEmbedding,
        });
        const candidatesById=new Map(candidates.map((listing)=>[String(listing._id),listing]));
        const results=ranked.map((match,index)=>{
            const signalLabels={
                semanticText:"multimodal text similarity",
                referenceImage:"multimodal reference-image similarity",
            };
            const evidence=Object.keys(match.signals).map((signal)=>signalLabels[signal]);
            if(Object.values(hardFilters).some((value)=>value !== "")){
                evidence.push("passed the selected hard filters");
            }
            return {
                ...candidatesById.get(match.id),
                aiMatch:{
                    rank:index+1,
                    rrfScore:match.score,
                    signals:match.signals,
                    explanation:`Ranked using ${evidence.join(", ")}. Scores are similarities/rank values, not probabilities.`,
                },
            };
        });

        return renderSearch(200,results,{
            active:true,
            query,
            category:category || "",
            hardFilters,
            resultCount:results.length,
        });
    }catch(error){
        if(error instanceof AIServiceError){
            console.error("AI search request failed:",error.message);
            const fallbackFilter={...listingFilter};
            if(query){
                const safeSearch=query.replace(/[.*+?^${}()|[\]\\]/g,"\\$&");
                fallbackFilter.$and=[
                    ...(fallbackFilter.$and || []),
                    {
                        $or:[
                            {title:{$regex:safeSearch,$options:"i"}},
                            {location:{$regex:safeSearch,$options:"i"}},
                            {country:{$regex:safeSearch,$options:"i"}},
                        ],
                    },
                ];
            }
            const fallbackListings=await Listing.find(fallbackFilter);
            return renderSearch(200,fallbackListings,{
                active:true,
                query,
                category:category || "",
                hardFilters,
                error:"AI search is unavailable right now. Showing standard keyword matches instead.",
            });
        }
        throw error;
    }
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
    if(!listing){
        req.flash("error","Listing you requested for does not exist!");
        return res.redirect("/listings");
    }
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


        const coverImage=req.files.image[0];
        
    const newListing = new Listing(req.body.listing);

    // if (req.file) {
    //     newListing.image = {
    //         url: req.file.path,
    //         filename: req.file.filename
    //     };
    // }

    newListing.owner = req.user._id;
    newListing.image={url:coverImage.path,filename:coverImage.filename};
    newListing.images=(req.files.images || []).map((file)=>({
        url:file.path,
        filename:file.filename,
    }));

    newListing.geometry=response.body.features[0].geometry
    let savedListing=await newListing.save();
    scheduleListingAIIndex(savedListing);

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
        const coverImage=req.files["listing[image]"]?.[0];
        if(coverImage){
        listing.image={url:coverImage.path,filename:coverImage.filename};
        await listing.save();
        }
    const additionalImages=req.files["listing[images]"] || [];
    if(additionalImages.length){
        listing.images=[...(listing.images || []),...additionalImages.map((file)=>({
            url:file.path,
            filename:file.filename,
        }))];
        await listing.save();
    }

    const updatedListing=await Listing.findById(id);
    if(updatedListing){
        scheduleListingAIIndex(updatedListing);
    }

    // to update image
    req.flash("success","Listing updated !");
    res.redirect(`/listings/${id}`);//redirect on show route
};


module.exports.destroyListing=async(req,res)=>{
    let{id}=req.params;
    let deletedListing=await Listing.findByIdAndDelete(id);
    await ListingAI.deleteOne({listingId:id});
    req.flash("success","Listing deleted !");
    res.redirect("/listings");
};