// after making all below check functionality of this
const User=require("../models/user.js");

module.exports.renderSignupForm=(req,res)=>{
    res.render("users/signup.ejs",{ page: 'signup' });
}

module.exports.signup=async(req,res)=>{
    try{
    let {username,email,password}=req.body;
    const newUser= new User({email,username});
    const registredUser=await User.register(newUser,password);
    console.log(registredUser);
    req.login(registredUser,(err)=>{//automatically login after signup
        if(err){
            return next(err);
        }
    req.flash("success","user was registered successfully");
    res.redirect("/listings");
    })

    }catch(e){
       req.flash("error",e.message); 
       res.redirect("/signup");
    }
};

module.exports.renderloginForm=(req,res)=>{
    res.render("users/login.ejs",{ page: 'login' });
}
// { page: 'login' }this is added for on login and signup page search buttton not showing

module.exports.login=async(req,res)=>{
        req.flash("success","Welcome back to wanderlust! You are logged in!");
        // res.redirect("/listings");
        // want to redirect to curr session page
        // res.redirect(req.session.redirectUrl);
        // res.redirect(res.locals.redirectUrl);
        let redirectUrl=res.locals.redirectUrl || "/listings";
        res.redirect(redirectUrl);
}

module.exports.logout=(req,res,next)=>{
   //take callback itself in brackte write what immdeitly want to happen
   //passport method
   req.logout((err)=>{//callback unction for handling errs
    if(err){
       return next(err);
    }
    req.flash("success","you are logged out!");
    res.redirect("/listings");
   })
}