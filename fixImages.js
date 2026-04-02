const mongoose = require("mongoose");
const Listing = require("./models/listing");

mongoose.connect("mongodb://127.0.0.1:27017/wanderlust")
  .then(() => console.log("DB connected"))
  .catch(err => console.log(err));

async function fixImages() {
  const result = await Listing.updateMany(
    {
      $or: [
        { "image.url": "" },
        { "image.url": { $exists: false } },
        { "image.url": null }
      ]
    },
    {
      $set: {
        "image.url": "https://images.unsplash.com/photo-1508261303786-7e4d87016854?auto=format&fit=crop&w=800&q=60"
      }
    }
  );

  console.log("Updated documents:", result.modifiedCount);
  mongoose.connection.close();
}

fixImages();
