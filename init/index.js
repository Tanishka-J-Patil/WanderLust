if (process.env.NODE_ENV !== "production") {
    require("dotenv").config();
}

const mongoose = require("mongoose");
const initData = require("./data.js");
const Listing = require("../models/listing.js");
const User = require("../models/user.js");
const getAtlasDatabaseUrl = require("../utils/atlasDatabaseUrl.js");
const atlasDatabaseUrl = getAtlasDatabaseUrl();
const seedOwnerId = "69646a748868ae6d24992bb9";

const initDB = async () => {
    await mongoose.connect(atlasDatabaseUrl);

    const owner = await User.findById(seedOwnerId).select("_id");
    if (!owner) {
        throw new Error("Seed owner was not found in the configured Atlas database.");
    }

    const seedListings = initData.data.map((listing) => ({
        ...listing,
        owner: owner._id,
    }));
    const existingTitles = new Set(
        await Listing.distinct("title", {
            title: { $in: seedListings.map((listing) => listing.title) },
        })
    );
    const newListings = seedListings.filter((listing) => !existingTitles.has(listing.title));

    if (newListings.length > 0) {
        await Listing.insertMany(newListings);
    }

    console.log(`Inserted ${newListings.length} new seed listings; skipped ${seedListings.length - newListings.length} existing titles.`);
};

if (require.main === module) {
    if (!process.argv.includes("--seed")) {
        console.error("Seeding is disabled by default. Pass --seed to insert only missing titles into Atlas.");
        process.exitCode = 1;
    } else {
        initDB()
            .catch((err) => {
                console.error("Atlas seed failed:", err.message);
                process.exitCode = 1;
            })
            .finally(() => mongoose.disconnect());
    }
}