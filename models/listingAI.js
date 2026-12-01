const mongoose = require("mongoose");

const listingAISchema = new mongoose.Schema(
    {
        listingId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Listing",
            required: true,
            unique: true,
        },
        textFingerprint: {
            type: String,
            required: true,
        },
        imageFingerprint: {
            type: String,
            required: true,
        },
        textEmbedding: {
            type: [Number],
            required: true,
        },
        imageEmbedding: {
            type: [Number],
            default: [],
        },
        galleryEmbeddings: {
            type: [[Number]],
            default: [],
        },
        imagePerceptualHashes: {
            type: [String],
            default: [],
        },
        embeddingModelVersion: {
            type: String,
            required: true,
        },
        indexedAt: {
            type: Date,
            required: true,
        },
        sentenceEmbedding: [Number],
        clipImageEmbedding: [Number],
        clipGalleryEmbeddings: [[Number]],
        sentenceModelVersion: String,
        clipModelVersion: String,
    },
    {
        collection: "listing_ai_features",
    }
);

module.exports = mongoose.model("ListingAI", listingAISchema);
