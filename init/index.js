const mongoose=require("mongoose");
const initData=require("./data.js");//initData is basically itself is object
const Listing=require("../models/listing.js");

// connect database to mongodb
const MONGO_URL="mongodb://127.0.0.1:27017/wanderlust";//copy from mongoose

main()
.then(()=>{
    console.log("connected to DB");
})
.catch((err)=>{
    console.log(err);
});

async function main(){
    await mongoose.connect(MONGO_URL);//url connection
}

const initDB=async()=>{
    await Listing.deleteMany({});//delete all data from database first then insert your data
    initData.data=initData.data.map((obj)=>({
    ...obj,owner:"69646a748868ae6d24992bb9"}));//map func create new array and insert the property in that
    await Listing.insertMany(initData.data);
    console.log("Data was initialized");
};

initDB();