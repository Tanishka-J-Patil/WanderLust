const mongoose=require("mongoose");
const Schema=mongoose.Schema;
const passportLocalMongoose=require("passport-local-mongoose").default;


const userSchema=new Schema({
    email:{
        type:String,
        required:true
    },
    role:{
        type:String,
        enum:["user","admin"],
        default:"user",
        required:true,
    },
    // username,hash,salt field and hashed password 
    // automatically added by password-local-mongoose
});
// username,hash,salt field and hashed password 
    // automatically added by below line
userSchema.plugin(passportLocalMongoose);

module.exports = mongoose.model('User', userSchema);