const mongoose = require("mongoose");

const signalSchema = new mongoose.Schema(
    {
        key: { type: String, required: true },
        label: { type: String, required: true },
        reason: { type: String, required: true },
        score: { type: Number, min: 0, max: 1, required: true },
    },
    { _id: false }
);

const relatedListingSchema = new mongoose.Schema(
    {
        listingId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Listing",
            required: true,
        },
        similarity: { type: Number, min: 0, max: 1, required: true },
        reason: { type: String, required: true },
    },
    { _id: false }
);

const aiTrustReviewSchema = new mongoose.Schema(
    {
        listingId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Listing",
            required: true,
            unique: true,
        },
        flagged: { type: Boolean, default: true, required: true },
        signals: { type: [signalSchema], default: [] },
        riskScore: { type: Number, min: 0, max: 100, required: true },
        priority: { type: String, enum: ["Low", "Medium", "High"], required: true },
        relatedListings: { type: [relatedListingSchema], default: [] },
        hashFailureCount: { type: Number, min: 0, default: 0 },
        status: {
            type: String,
            enum: ["Pending", "Legitimate", "Escalated"],
            default: "Pending",
            required: true,
        },
        adminNote: { type: String, maxlength: 2000, default: "" },
        clarificationRequest: { type: String, maxlength: 1000, default: "" },
        clarificationRequestedAt: Date,
        reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
        reviewedAt: Date,
        analyzedAt: { type: Date, required: true },
    },
    { timestamps: true, collection: "ai_trust_reviews" }
);

aiTrustReviewSchema.index({ flagged: 1, status: 1, priority: 1 });

module.exports = mongoose.model("AITrustReview", aiTrustReviewSchema);
