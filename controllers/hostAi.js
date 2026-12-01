const sharp = require("sharp");
const Listing = require("../models/listing");
const aiClient = require("../utils/aiClient");
const {
    ensureListingAI,
    ensureListingPerceptualHashes,
    mapWithConcurrency,
} = require("../utils/aiSearch");
const { analyzeHostListing, getCategoryImagePrompts } = require("../utils/aiTrust");
const { perceptualHash } = require("../utils/perceptualHash");

const MAX_SOURCE_IMAGE_BYTES = 5 * 1024 * 1024;
const MAX_ANALYSIS_IMAGE_BYTES = 5 * 1024 * 1024;
const HOST_WARNING_MESSAGES = {
    duplicate_images: "Similar or duplicate photo found in another listing.",
    similar_images: "A photo may look similar to one in another listing.",
    duplicate_listings: "Similar listing details found. Please review them.",
    image_category_mismatch: "The uploaded photo may not match the selected property category.",
    image_text_mismatch: "The uploaded photo may not match your listing details.",
    category_content_mismatch: "The selected category may not match your listing details.",
    price_outlier: "The price looks unusual compared with similar listings.",
    missing_information: "Some listing information is missing or incomplete.",
    many_images: "Please review the photos selected for this listing.",
};

function getString(value, maximumLength) {
    return typeof value === "string" ? value.trim().slice(0, maximumLength) : "";
}

function normalizeListingValues(bodyListing = {}) {
    const rawPrice = bodyListing.price;
    const price = rawPrice === "" || rawPrice == null ? null : Number(rawPrice);
    return {
        title: getString(bodyListing.title, 200),
        description: getString(bodyListing.description, 4000),
        location: getString(bodyListing.location, 200),
        country: getString(bodyListing.country, 100),
        category: getString(bodyListing.category, 100).toLowerCase(),
        price: Number.isFinite(price) ? price : null,
    };
}

function getUploadedFiles(files = {}) {
    const coverFile = files.image?.[0] || files["listing[image]"]?.[0] || null;
    const galleryFiles = [
        ...(files.images || []),
        ...(files["listing[images]"] || []),
    ];
    return { coverFile, galleryFiles };
}

async function prepareImage(file) {
    if (!Buffer.isBuffer(file?.buffer) || file.buffer.length === 0 ||
        file.buffer.length > MAX_SOURCE_IMAGE_BYTES) {
        throw new aiClient.AIServiceError("Each image for an AI check must be between 1 byte and 5 MB.");
    }

    let buffer;
    try {
        buffer = await sharp(file.buffer, { limitInputPixels: 40_000_000 })
            .rotate()
            .resize(1600, 1600, { fit: "inside", withoutEnlargement: true })
            .jpeg({ quality: 85 })
            .toBuffer();
    } catch {
        throw new aiClient.AIServiceError("An uploaded image could not be decoded for AI analysis.");
    }

    if (buffer.length > MAX_ANALYSIS_IMAGE_BYTES) {
        throw new aiClient.AIServiceError("A processed image exceeds the 5 MB AI analysis limit.");
    }
    return buffer;
}

function normalizeImageBuffer(buffer) {
    return prepareImage({ buffer });
}

function getHostWarnings(signals) {
    return [...new Set(signals.map((signal) =>
        HOST_WARNING_MESSAGES[signal.key] || "Please review your listing details and photos."
    ))];
}

function keywordFallbackMatches(candidate, existingListings) {
    const title = getString(candidate.title, 200).toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
    if (!title) {
        return [];
    }
    const candidateWords = new Set(title.split(/\s+/).filter((word) => word.length > 2));
    if (!candidateWords.size) {
        return [];
    }

    return existingListings
        .map((listing) => {
            const existingTitle = String(listing.title || "").toLowerCase()
                .replace(/[^a-z0-9]+/g, " ")
                .trim();
            const existingWords = new Set(existingTitle.split(/\s+/).filter((word) => word.length > 2));
            const sharedWords = [...candidateWords].filter((word) => existingWords.has(word));
            const overlap = sharedWords.length / Math.max(candidateWords.size, existingWords.size, 1);
            return { listing, overlap, sharedWords };
        })
        .filter((match) => match.overlap >= 0.5)
        .sort((left, right) => right.overlap - left.overlap)
        .slice(0, 10)
        .map((match) => ({
            listing: match.listing,
            similarity: match.overlap,
            reason: `Keyword overlap: ${match.sharedWords.join(", ")}.`,
            matchTypes: ["Keyword overlap (AI unavailable)"],
            sameHost: String(match.listing.owner) === String(candidate.owner),
        }));
}

function renderCheckResult(res, { existingListing, originalImageUrl, formValues, hostCheck }) {
    if (existingListing) {
        return res.render("listings/edit.ejs", {
            listing: existingListing,
            originalImageUrl,
            formValues,
            hostCheck,
        });
    }
    return res.render("listings/new.ejs", { formValues, hostCheck });
}

function createCandidate(values, owner, existingListing, coverFile, galleryFiles) {
    const hasUploadedCover = Boolean(coverFile);
    return {
        _id: "host-check-candidate",
        owner,
        ...values,
        image: hasUploadedCover
            ? { url: "memory://replacement-cover" }
            : existingListing?.image,
        images: [
            ...(existingListing?.images || []),
            ...galleryFiles.map((file, index) => ({
                url: `memory://gallery-${index}`,
                filename: file.originalname,
            })),
        ],
    };
}

async function getExistingCatalog(editingListingId) {
    const filter = editingListingId ? { _id: { $ne: editingListingId } } : {};
    return Listing.find(filter).lean();
}

async function buildCandidateFeatures(candidate, existingListing, coverFile, galleryFiles) {
    const normalizedFiles = await mapWithConcurrency(
        [coverFile, ...galleryFiles].filter(Boolean),
        2,
        async (file) => normalizeImageBuffer(file.buffer)
    );
    const uploadEmbeddings = await mapWithConcurrency(
        normalizedFiles,
        2,
        async (buffer) => aiClient.encodeImage({ buffer, mimetype: "image/jpeg" })
    );
    const uploadHashes = await mapWithConcurrency(
        normalizedFiles,
        2,
        async (buffer) => perceptualHash(buffer)
    );
    const hasCandidatePhotos = Boolean(
        coverFile ||
        galleryFiles.length ||
        existingListing?.image?.url ||
        existingListing?.images?.some((image) => image?.url)
    );
    const categoryPrompts = hasCandidatePhotos ? getCategoryImagePrompts() : null;
    const [textEmbedding, categoryVectors] = await Promise.all([
        aiClient.encodeListingText(candidate),
        categoryPrompts ? aiClient.encodeTexts(Object.values(categoryPrompts)) : null,
    ]);
    const categoryEmbeddings = categoryPrompts
        ? Object.fromEntries(
            Object.keys(categoryPrompts).map((category, index) => [category, categoryVectors[index]])
        )
        : null;

    let existingFeature = null;
    let existingHashes = [];
    if (existingListing) {
        existingFeature = await ensureListingAI(existingListing);
        existingHashes = await ensureListingPerceptualHashes(existingListing, existingFeature);
    }

    let uploadIndex = 0;
    const imageEmbedding = coverFile
        ? uploadEmbeddings[uploadIndex++]
        : existingFeature?.imageEmbedding;
    const imagePerceptualHashes = coverFile
        ? [uploadHashes.shift()]
        : existingListing?.image?.url
            ? [existingHashes[0]].filter(Boolean)
            : [];
    const galleryEmbeddings = [
        ...(existingFeature?.galleryEmbeddings || []),
        ...uploadEmbeddings.slice(uploadIndex),
    ];
    const galleryHashes = [
        ...(existingListing?.images?.length ? existingHashes.slice(existingListing.image?.url ? 1 : 0) : []),
        ...uploadHashes,
    ];

    return {
        textEmbedding,
        categoryEmbeddings,
        imageEmbedding: imageEmbedding || [],
        galleryEmbeddings,
        imagePerceptualHashes: [...imagePerceptualHashes, ...galleryHashes],
    };
}

async function checkListing(req, res) {
    const formValues = normalizeListingValues(req.body?.listing);
    const editingListingId = req.params.id || null;
    const existingListing = editingListingId
        ? await Listing.findById(editingListingId).lean()
        : null;
    if (editingListingId && !existingListing) {
        req.flash("error", "Listing you requested for does not exist.");
        return res.redirect("/listings");
    }

    const { coverFile, galleryFiles } = getUploadedFiles(req.files);
    const candidate = createCandidate(
        formValues,
        req.user._id,
        existingListing,
        coverFile,
        galleryFiles
    );
    const originalImageUrl = existingListing?.image?.url
        ? existingListing.image.url.replace("/upload", "/upload/c_fill,h_300,h_250")
        : "";

    let existingListings = [];
    try {
        existingListings = await getExistingCatalog(editingListingId);
        const [features, candidateFeature] = await Promise.all([
            mapWithConcurrency(existingListings, 2, async (listing) => {
                const feature = await ensureListingAI(listing);
                let imagePerceptualHashes = [];
                try {
                    imagePerceptualHashes = await ensureListingPerceptualHashes(listing, feature);
                } catch (error) {
                    console.warn(`Photo hashing skipped for listing ${listing._id}: ${error.message}`);
                }
                return { ...feature, imagePerceptualHashes };
            }),
            buildCandidateFeatures(candidate, existingListing, coverFile, galleryFiles),
        ]);
        const featuresById = new Map(
            features.map((feature) => [String(feature.listingId), feature])
        );
        const result = analyzeHostListing(candidate, existingListings, featuresById, candidateFeature);
        const warnings = getHostWarnings(result.signals);

        return renderCheckResult(res, {
            existingListing,
            originalImageUrl,
            formValues,
            hostCheck: {
                ...result,
                warnings,
                hasIssues: warnings.length > 0,
                checked: true,
            },
        });
    } catch (error) {
        if (!(error instanceof aiClient.AIServiceError)) {
            throw error;
        }

        console.error("Host AI listing check failed:", error.message);
        const fallbackMatches = keywordFallbackMatches(candidate, existingListings);
        return renderCheckResult(res, {
            existingListing,
            originalImageUrl,
            formValues,
            hostCheck: {
                checked: true,
                error: "The listing check is unavailable right now. Review the photos and details before publishing.",
                signals: [],
                warnings: [],
                matches: fallbackMatches,
                riskScore: 0,
                priority: "Unavailable",
            },
        });
    }
}

module.exports = {
    checkListing,
    keywordFallbackMatches,
    normalizeListingValues,
};
