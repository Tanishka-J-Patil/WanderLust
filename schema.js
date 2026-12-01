const Joi = require('joi');
// use for object schema validation 
// it is a tool install from npm
// this schema not for mongoose but for server side schema validation
// for client side validation we use form
module.exports.listingSchema = Joi.object({
    listing:Joi.object({
    title: Joi.string().required(),
    description: Joi.string().required(),
    location: Joi.string().required(),
    country: Joi.string().required(),
    price: Joi.number().required().min(0),
    image: Joi.object({
        url: Joi.string().allow("", null)
    }).optional(),

    category: Joi.string().valid("farms", "mountains", "arctic", "rooms", "iconic cities", "castles", "camping", "domes", "boats").insensitive().optional(),
    
    }).required(), 
});


module.exports.reviewSchema=Joi.object({
    review:Joi.object({
        rating:Joi.number().required().min(1).max(5),
        comment:Joi.string().required(),
    }).required()
});

module.exports.aiSearchSchema=Joi.object({
    query:Joi.string().trim().max(2000).allow("").default(""),
    destination:Joi.string().trim().max(150).allow("").default(""),
    category:Joi.string().valid("farms","mountains","arctic","rooms","iconic cities","castles","camping","domes","boats").allow("").default(""),
    minPrice:Joi.number().min(0).empty("").optional(),
    maxPrice:Joi.number().min(0).empty("").optional(),
});