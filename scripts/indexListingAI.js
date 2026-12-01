if (process.env.NODE_ENV !== "production") {
    require("dotenv").config();
}

const mongoose = require("mongoose");
const Listing = require("../models/listing");
const ListingAI = require("../models/listingAI");
const getAtlasDatabaseUrl = require("../utils/atlasDatabaseUrl");
const { ensureListingAI, mapWithConcurrency } = require("../utils/aiSearch");
const {
    EMBEDDING_MODEL_VERSION,
    assertCloudflareConfigured,
} = require("../utils/aiClient");

async function main() {
    assertCloudflareConfigured();
    await mongoose.connect(getAtlasDatabaseUrl());
    try {
        const staleFeatures = await ListingAI.find({
            embeddingModelVersion: { $ne: EMBEDDING_MODEL_VERSION },
        }).select("listingId").lean();
        const listingIds = staleFeatures.map((feature) => feature.listingId);
        const listings = listingIds.length
            ? await Listing.find({ _id: { $in: listingIds } }).lean()
            : [];
        if (listings.length !== staleFeatures.length) {
            throw new Error("Some stale AI metadata records do not have a matching listing.");
        }
        await mapWithConcurrency(listings, 2, async (listing) => {
            try {
                return await ensureListingAI(listing);
            } catch (error) {
                throw new Error(`Listing ${listing._id}: ${error.message}`, { cause: error });
            }
        });
        console.log(`Reindexed ${listings.length} stale AI metadata records.`);
    } finally {
        await mongoose.disconnect();
    }
}

main().catch((error) => {
    console.error("Could not index listing AI features:", error.message);
    process.exitCode = 1;
});
