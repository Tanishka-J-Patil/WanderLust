// making schema and export it into app.js and use
const mongoose=require("mongoose");
const Schema=mongoose.Schema;
const Review=require("./review.js");

const listingSchema=new Schema({
    // requring title
    title:{
        type:String,
        required:true,
    },
    description:String,
    image: {
      url:String,
      filename:String,
  // url: {
  //   type: String,
  //   // default: "https://images.unsplash.com/photo-1508261303786-7e4d87016854?auto=format&fit=crop&w=800&q=60",
  //    default:"https://unsplash.com/photos/pancakes-with-fruit-and-cream-served-outdoors-tDL0gmzpppw",
  //   set: (v) => {
  //     if (!v || v.trim() === "") {
  //       return "https://unsplash.com/photos/pancakes-with-fruit-and-cream-served-outdoors-tDL0gmzpppw";
  //     }
  //     return v;
  //   }
  // }
},
    images: [
      {
        url: String,
        filename: String,
      },
    ],

    price:{
        type:Number,
        
    },
    location:String,
    country:String,
    reviews:[
      {
        type:Schema.Types.ObjectId,
        ref:"Review",
      }
    ],
    owner:
      {
      type:Schema.Types.ObjectId,
      ref:"User",
    },
    geometry:{
      type: {
      type: String, // Don't do `{ location: { type: String } }`
      enum: ['Point'], // 'location.type' must be 'Point'
      required: true
    },
    coordinates: {
      type: [Number],
      required: true
    },
    },
    category:{
      type:String,
      lowercase:true,
      enum:["farms","mountains","arctic","rooms","iconic cities","castles","camping","domes","boats"],
    },
});

// post mongoose middleware creating for 
// use when we want to delete listing then all the revies we want to delete
listingSchema.post("findOneAndDelete",async(listing)=>{
  if(listing){
    await Review.deleteMany({_id:{$in:listing.reviews}});
  }
});


// model creation
const Listing=mongoose.model("Listing",listingSchema);
module.exports=Listing;