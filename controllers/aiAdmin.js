const Listing = require("../models/listing");
const AITrustReview = require("../models/aiTrustReview");
const aiClient = require("../utils/aiClient");
const {
    ensureListingAI,
    ensureListingPerceptualHashes,
    mapWithConcurrency,
} = require("../utils/aiSearch");
const { analyzeListingTrust } = require("../utils/aiTrust");

async function loadTrustSnapshot() {
    const listings = await Listing.find().lean();
    const hashFailures = [];
    const indexedFeatures = await mapWithConcurrency(listings, 2, async (listing) => {
        const feature = await ensureListingAI(listing);
        let imagePerceptualHashes = feature.imagePerceptualHashes || [];
        try {
            imagePerceptualHashes = await ensureListingPerceptualHashes(listing, feature);
        } catch (error) {
            hashFailures.push(String(listing._id));
            console.warn(`Photo hashing skipped for listing ${listing._id}: ${error.message}`);
        }
        return { ...feature, imagePerceptualHashes };
    });
    const featuresById = new Map(
        indexedFeatures.map((feature) => [String(feature.listingId), feature])
    );
    return { listings, featuresById, hashFailureCount: hashFailures.length };
}

function summarizeScan(records, scannedListingCount, hashFailureCount = 0) {
    const hasSignal = (record, key) => (record.signals || []).some((signal) => signal.key === key);
    const similarPairs = new Set();
    for (const record of records) {
        for (const related of record.relatedListings || []) {
            const left = String(record.listingId);
            const right = String(related.listingId);
            similarPairs.add([left, right].sort().join(":"));
        }

    }

    return {
        scannedListings: scannedListingCount,
        duplicateImages: records.filter((record) => hasSignal(record, "duplicate_images")).length,
        similarListings: similarPairs.size,
        duplicateListings: records.filter((record) => hasSignal(record, "duplicate_listings")).length,
        priceAnomalies: records.filter((record) => hasSignal(record, "price_outlier")).length,
        inconsistencies: records.filter((record) =>
            hasSignal(record, "image_text_mismatch") ||
            hasSignal(record, "category_content_mismatch")
        ).length,
        missingInformation: records.filter((record) => hasSignal(record, "missing_information")).length,
        listingsRequiringReview: records.filter((record) =>
            record.flagged && record.status !== "Legitimate"
        ).length,
        hashFailureCount,
        analyzedAt: records[0]?.analyzedAt || null,
    };
}

async function getLatestScanStats() {
    const latestRecord = await AITrustReview.findOne()
        .sort({ analyzedAt: -1 })
        .select("analyzedAt")
        .lean();
    if (!latestRecord?.analyzedAt) {
        return null;
    }

    const records = await AITrustReview.find({ analyzedAt: latestRecord.analyzedAt })
        .select("listingId flagged status signals relatedListings hashFailureCount")
        .lean();
    return summarizeScan(records, records.length, records[0]?.hashFailureCount || 0);
}

async function persistTrustAnalysis(listings, reviews, hashFailureCount) {
    const listingIds = listings.map((listing) => listing._id);
    const reviewById = new Map(reviews.map((review) => [String(review.listingId), review]));
    const previousReviews = await AITrustReview.find({ listingId: { $in: listingIds } })
        .select("listingId status")
        .lean();
    const previousById = new Map(
        previousReviews.map((review) => [String(review.listingId), review])
    );
    const now = new Date();
    const records = listings.map((listing) => {
        const listingId = String(listing._id);
        const analysis = reviewById.get(listingId);
        const previous = previousById.get(listingId);
        let status = previous?.status || "Pending";
        if (analysis && status === "Legitimate") {
            status = "Pending";
        }

        return {
            listingId: listing._id,
            flagged: Boolean(analysis),
            signals: analysis?.signals || [],
            riskScore: analysis?.riskScore || 0,
            priority: analysis?.priority || "Low",
            relatedListings: analysis?.relatedListings || [],
            status,
            analyzedAt: now,
            hashFailureCount,
        };
    });

    await Promise.all(records.map((record) => AITrustReview.updateOne(
        { listingId: record.listingId },
        { $set: record },
        { upsert: true, runValidators: true, setDefaultsOnInsert: true }
    )));

    return summarizeScan(records, listings.length, hashFailureCount);
}

module.exports.renderReviewQueue = async (req, res) => {
    const [reviews, scanStats] = await Promise.all([
        AITrustReview.find({
            $or: [
                { flagged: true, status: { $ne: "Legitimate" } },
                { status: "Escalated" },
            ],
        })
            .sort({ riskScore: -1, analyzedAt: -1 })
            .populate({ path: "listingId", populate: { path: "owner", select: "email username" } })
            .populate("relatedListings.listingId")
            .lean(),
        getLatestScanStats(),
    ]);
    res.render("ai/review.ejs", { reviews, scanStats });
};

module.exports.scanReviews = async (req, res) => {
    let snapshot;
    try {
        snapshot = await loadTrustSnapshot();
    } catch (error) {
        if (!(error instanceof aiClient.AIServiceError)) {
            throw error;
        }
        console.error("AI trust scan failed:", error.message);
        req.flash("error", "AI trust scan could not complete because Cloudflare AI or listing metadata is unavailable. No scan results were saved.");
        return res.redirect("/ai/review");
    }

    const results = analyzeListingTrust(snapshot.listings, snapshot.featuresById);
    const summary = await persistTrustAnalysis(
        snapshot.listings,
        results,
        snapshot.hashFailureCount
    );
    req.flash(
        "success",
        `Scan complete: ${summary.scannedListings} listings scanned; ${summary.duplicateImages} listings with duplicate-photo signals; ${summary.similarListings} similar listing pairs; ${summary.priceAnomalies} price anomalies; ${summary.inconsistencies} content inconsistencies; ${summary.listingsRequiringReview} listings requiring human review. No automatic enforcement was taken.`
    );
    return res.redirect("/ai/review");
};

module.exports.updateReview = async (req, res) => {
    const { action } = req.body;
    const adminNote = typeof req.body.adminNote === "string" ? req.body.adminNote.trim() : "";
    const clarificationRequest = typeof req.body.clarificationRequest === "string"
        ? req.body.clarificationRequest.trim()
        : "";
    if (adminNote.length > 2000 || clarificationRequest.length > 1000) {
        req.flash("error", "Review notes or clarification request exceed the allowed length.");
        return res.redirect("/ai/review");
    }

    const review = await AITrustReview.findById(req.params.reviewId);
    if (!review) {
        req.flash("error", "AI review record was not found.");
        return res.redirect("/ai/review");
    }

    if (action === "legitimate") {
        review.status = "Legitimate";
        review.adminNote = adminNote;
        review.reviewedBy = req.user._id;
        review.reviewedAt = new Date();
    } else if (action === "escalate") {
        review.status = "Escalated";
        review.adminNote = adminNote;
        review.reviewedBy = req.user._id;
        review.reviewedAt = new Date();
    } else if (action === "request_clarification") {
        if (!clarificationRequest) {
            req.flash("error", "Enter the clarification you want to request.");
            return res.redirect("/ai/review");
        }
        review.clarificationRequest = clarificationRequest;
        review.clarificationRequestedAt = new Date();
        review.adminNote = adminNote;
        review.reviewedBy = req.user._id;
        review.reviewedAt = new Date();
    } else {
        req.flash("error", "Choose a valid admin review action.");
        return res.redirect("/ai/review");
    }

    await review.save();
    req.flash("success", "Admin review action saved. The listing and host account were not changed.");
    return res.redirect("/ai/review");
};

module.exports.getLatestScanStats = getLatestScanStats;
module.exports.loadTrustSnapshot = loadTrustSnapshot;
module.exports.persistTrustAnalysis = persistTrustAnalysis;
module.exports.summarizeScan = summarizeScan;
