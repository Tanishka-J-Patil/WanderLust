if(process.env.NODE_ENV!="production"){
    // after deployment time we create new environmental variable
    // NODE_ENV and set its value to production
require('dotenv').config();
}
// console.log(process.env.SECRET);//WE CAN ACEESS KEY VALUE PAIR FROM .ENV FILE


const express=require("express");
const app=express();
const mongoose=require("mongoose");
const path=require("path");
const methodOverride=require("method-override");
const ejsMate=require("ejs-mate");
const ExpressError=require("./utils/ExpressError.js");
const getAtlasDatabaseUrl=require("./utils/atlasDatabaseUrl.js");
const dbUrl=getAtlasDatabaseUrl();

const Review=require("./models/review.js");//model
const session=require("express-session");
// requring mongo-connect
const {MongoStore} = require('connect-mongo');
const flash=require("connect-flash");
// to use listing.js
const listingsRouter=require("./routes/listing.js");
// to use reviews.js
const reviewsRouter=require("./routes/reviews.js");
const passport=require("passport");
const LocalStrategy=require("passport-local");
const User=require("./models/user.js");
// to use user.js
const userRouter=require("./routes/user.js");
const aiAdminRouter=require("./routes/aiAdmin.js");


const port = process.env.PORT || 8080;

async function main(){
     await mongoose.connect(dbUrl);
}

app.set("view engine","ejs");
app.set("views",path.join(__dirname,"views"));
app.use(express.urlencoded({extended:true}));
app.use(express.json());

app.use(methodOverride("_method"));
app.engine('ejs', ejsMate);
app.use(express.static(path.join(__dirname,"/public")));//static files data are used by all pages


// connect-mongo
const store=MongoStore.create({
    mongoUrl:dbUrl,
    crypto:{
        secret:process.env.SECRET,
    },
    touchAfter:24*3600,
});

store.on("error",(err)=>{
    console.log("ERROR in MONGO SESSION STORE",err);
});


// define session options
const sessionOptions={
    store,
    secret:process.env.SECRET,
    resave:false,
    saveUninitialized:false,
    cookie:{
       expires:Date.now()+7*24*60*60*1000,//Date.now() give current date
        maxAge:7*24*60*60*1000,
        httpOnly:true//for cross scripting attacks we use this
    }
};

app.get("/", (req, res) => {
  if (req.isAuthenticated()) {
    return res.redirect("/listings");
  }
  res.redirect("/login");
});


    


app.use(session(sessionOptions));
app.use(flash());

// passport also uses sessions
app.use(passport.initialize());//middleware
app.use(passport.session());
passport.use(new LocalStrategy(User.authenticate()));

passport.serializeUser(User.serializeUser());//info related user is stored
passport.deserializeUser(User.deserializeUser());//info related user is unstored/remove

//middleware
app.use((req,res,next)=>{
    // res.locals.succes is an array
    res.locals.success=req.flash("success");
    // console.log(res.locals.success);
    res.locals.error=req.flash("error");
    // following variable for req.user used in navbar.ejs for accessing it
    res.locals.currUser=req.user;//means curr session is going on for which user 
    res.locals.page = '';
    next();
});

// app.get("/demouser",async(req,res)=>{
//     let fakeuser=new User({
//         email:"student@gmail.com",
//         username:"student",
//     });
//     // search register
//     let registeredUser=await User.register(fakeuser,"helloWorld");//register is static method
//     res.send(registeredUser);
// });


//listing middleware
app.use("/listings",listingsRouter);

// Reviews
app.use("/listings/:id/reviews",reviewsRouter);

// user
app.use("/",userRouter);
app.use("/ai",aiAdminRouter);

// if any request is not match with any route then
app.all(/.*/,(req,res,next)=>{
    next(new ExpressError(404,"Page not Found!"));
});


// global error handling middleware should be at last
app.use((err,req,res,next)=>{//middleware
    // res.send("something went wrong");
    let{statusCode=500,message="something went wrong"}=err;//deconstruct expresserror
    // res.status(statusCode).send(message);
    res.status(statusCode).render("error.ejs",{err});
    
});

main()
    .then(()=>{
        console.log("connected to DB");
        app.listen(port,()=>{
            console.log(`server is listening to port ${port}`);
        });
    })
    .catch((err)=>{
        console.error("MongoDB Atlas connection failed:",err.message);
        process.exit(1);
    });

//access lisitng
// app.get("/testListing",async(req,res)=>{
//     // new document creation
// let sampleListing=new Listing({
//     title:"My New Villa",
//     description:"BY the Beach",
//     price:1200,
//     location:"Alibaug",
//     country:"India",
//     });
    
//     // saving sample listing in database
//     await sampleListing.save();
//     console.log("sample was saved");//shows on terminal
//     res.send("successful testing");//shows on page
// });

// 1)index route

