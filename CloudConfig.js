const cloudinary = require('cloudinary').v2
const { CloudinaryStorage } = require('multer-storage-cloudinary');

// in this passing configuration details
// configuration means kisi chiz ko jodna
// connecting backend with cloudinary account we need info from env file
cloudinary.config({
    // BY DEFAULT THIS NAMES ARE USED TO SEND CONFIGURATION
    // cloud_name,api_key,api_secret
    cloud_name:process.env.CLOUD_NAME,
    api_key:process.env.CLOUD_API_KEY,
    api_secret:process.env.CLOUD_API_SECRET,

});

const storage = new CloudinaryStorage({
  cloudinary: cloudinary,
  params: {
    folder: 'wanderlust_DEV',//on clodinary we want this name folder
    allowedFormats: ["png","jpg","jpeg","webp","avif","heic","heif","gif","bmp","tif","tiff"],
    
  },
});

module.exports={
    cloudinary,
    storage,
};