if (process.env.NODE_ENV !== "production") {
  require("dotenv").config();
}

const mongoose = require("mongoose");
const Listing = require("./models/listing");
const getAtlasDatabaseUrl = require("./utils/atlasDatabaseUrl");

async function fixImages() {
  await mongoose.connect(getAtlasDatabaseUrl());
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
}

if (require.main === module) {
  fixImages()
    .catch((err) => {
      console.error("Atlas image update failed:", err.message);
      process.exitCode = 1;
    })
    .finally(() => mongoose.disconnect());
}
