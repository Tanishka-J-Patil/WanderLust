const { cosineSimilarity } = require("./aiSearch");
const { hammingDistance } = require("./perceptualHash");

const SIGNAL_WEIGHTS = {
    price_outlier: 24,
    category_content_mismatch: 18,
    image_category_mismatch: 22,
    image_text_mismatch: 20,
    missing_information: 10,
    many_images: 8,
    duplicate_images: 30,
    similar_images: 22,
    duplicate_listings: 26,
};
const DUPLICATE_PHASH_DISTANCE = 8;
const DUPLICATE_VISUAL_SIMILARITY = 0.94;
const SIMILAR_VISUAL_SIMILARITY = 0.84;
const DUPLICATE_TEXT_SIMILARITY = 0.92;
const IMAGE_TEXT_SIMILARITY_FLOOR = 0.2;
const IMAGE_CATEGORY_SIMILARITY_FLOOR = 0.2;
const IMAGE_CATEGORY_MISMATCH_MARGIN = 0.05;
const CATEGORY_IMAGE_DESCRIPTIONS = {
    rooms: "a private guest room or bedroom inside a home or hotel",
    "iconic cities": "an urban apartment, city loft, downtown home, or famous city skyline",
    mountains: "mountain accommodation with alpine scenery, hills, or mountain peaks",
    arctic: "arctic accommodation with snow, ice, an igloo, or northern lights",
    castles: "a historic castle stay with stone walls, towers, or medieval architecture",
    camping: "an outdoor campsite with a tent, glamping shelter, or campfire",
    farms: "a rural farmhouse, vineyard, orchard, plantation, or farmland",
    domes: "a dome-shaped geodesic accommodation or dome shelter",
    boats: "a houseboat, yacht, sailboat, or floating accommodation",
};
const CATEGORY_TERMS = {
    "iconic cities": ["paris", "manhattan", "skyline", "downtown", "metropolis"],
    mountains: ["mountain", "alpine", "himalaya", "valley", "peak", "hill"],
    arctic: ["arctic", "aurora", "igloo", "fjord", "lapland", "lofoten", "snowfield"],
    castles: ["castle", "medieval", "heritage", "fortress", "keep"],
    camping: ["camping", "tent", "glamping", "campfire", "stargazing"],
    farms: ["farm", "farmhouse", "vineyard", "plantation", "orchard", "ranch", "coconut", "olive grove"],
    domes: ["dome", "geodesic"],
    boats: ["boat", "yacht", "sailboat", "houseboat", "catamaran"],
    rooms: ["guest room", "bedroom", "hotel room", "private room", "guesthouse"],
};

function quantile(values, fraction) {
    const sorted = [...values].sort((left, right) => left - right);
    if (!sorted.length) {
        return null;
    }
    const position = (sorted.length - 1) * fraction;
    const lower = Math.floor(position);
    const upper = Math.ceil(position);
    if (lower === upper) {
        return sorted[lower];
    }
    return sorted[lower] + ((sorted[upper] - sorted[lower]) * (position - lower));
}

function textCategoryEvidence(listing) {
    return `${listing.title || ""} ${listing.description || ""} ${listing.location || ""}`.toLowerCase();
}

function addSignal(signalsById, listingId, signal) {
    const signals = signalsById.get(String(listingId));
    const existing = signals.find((entry) => entry.key === signal.key);
    if (!existing) {
        signals.push(signal);
        return;
    }

    existing.score = Math.max(existing.score, signal.score);
    if (!existing.reason.includes(signal.reason)) {
        existing.reason = `${existing.reason} ${signal.reason}`;
    }
}

function getListingImages(listing) {
    return [listing.image, ...(listing.images || [])].filter((image) => image?.url);
}

function imageVectors(feature) {
    return [feature?.imageEmbedding, ...(feature?.galleryEmbeddings || [])]
        .filter((embedding) => Array.isArray(embedding) && embedding.length);
}

function maximumVectorSimilarity(leftVectors, rightVectors) {
    let best = -1;
    for (const left of leftVectors) {
        for (const right of rightVectors) {
            try {
                best = Math.max(best, cosineSimilarity(left, right));
            } catch {
                continue;
            }
        }
    }
    return best;
}

function vectorSimilarity(left, right) {
    try {
        return cosineSimilarity(left, right);
    } catch {
        return -1;
    }
}

function normalizeTitle(title) {
    return String(title || "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, " ")
        .trim();
}

function getCategoryImagePrompt(category) {
    const normalizedCategory = String(category || "").trim().toLowerCase();
    const description = CATEGORY_IMAGE_DESCRIPTIONS[normalizedCategory] ||
        `a lodging property in the ${normalizedCategory || "unspecified"} category`;
    return `A photograph of ${description}.`;
}

function getCategoryImagePrompts() {
    return Object.fromEntries(
        Object.keys(CATEGORY_IMAGE_DESCRIPTIONS).map((category) => [
            category,
            getCategoryImagePrompt(category),
        ])
    );
}

function scoreListingPair(leftFeature, rightFeature, leftListing = {}, rightListing = {}) {
    let nearestHashDistance = Infinity;
    for (const leftHash of leftFeature?.imagePerceptualHashes || []) {
        for (const rightHash of rightFeature?.imagePerceptualHashes || []) {
            if (/^[a-f0-9]{16}$/i.test(leftHash) && /^[a-f0-9]{16}$/i.test(rightHash)) {
                nearestHashDistance = Math.min(nearestHashDistance, hammingDistance(leftHash, rightHash));
            }
        }
    }

    const visualSimilarity = maximumVectorSimilarity(imageVectors(leftFeature), imageVectors(rightFeature));
    const textSimilarity = vectorSimilarity(leftFeature?.textEmbedding, rightFeature?.textEmbedding);
    const leftTitle = normalizeTitle(leftListing.title);
    const rightTitle = normalizeTitle(rightListing.title);
    const matchingTitle = leftTitle.length >= 8 && leftTitle === rightTitle;
    const perceptualSimilarity = Number.isFinite(nearestHashDistance)
        ? 1 - (nearestHashDistance / 64)
        : -1;
    const duplicateImage = nearestHashDistance <= DUPLICATE_PHASH_DISTANCE ||
        visualSimilarity >= DUPLICATE_VISUAL_SIMILARITY;
    const similarImage = !duplicateImage && visualSimilarity >= SIMILAR_VISUAL_SIMILARITY;
    const duplicateListing = matchingTitle || textSimilarity >= DUPLICATE_TEXT_SIMILARITY;
    return {
        hashDistance: nearestHashDistance,
        visualSimilarity,
        textSimilarity,
        similarity: Math.max(perceptualSimilarity, visualSimilarity, textSimilarity),
        duplicateImage,
        similarImage,
        duplicateListing,
        matched: duplicateImage || similarImage || duplicateListing,
    };
}

function analyzeListingTrust(listings, featuresById) {
    const signalsById = new Map(listings.map((listing) => [String(listing._id), []]));
    const relatedById = new Map(listings.map((listing) => [String(listing._id), new Map()]));
    const listingById = new Map(listings.map((listing) => [String(listing._id), listing]));

    const pricesByCategory = new Map();
    for (const listing of listings) {
        if (Number.isFinite(listing.price) && listing.price > 0) {
            const category = String(listing.category || "unknown").toLowerCase();
            const prices = pricesByCategory.get(category) || [];
            prices.push(listing.price);
            pricesByCategory.set(category, prices);
        }
    }

    for (const listing of listings) {
        const listingId = String(listing._id);
        const features = featuresById.get(listingId);
        const category = String(listing.category || "").toLowerCase();
        const categoryPrices = pricesByCategory.get(category) || [];
        if (categoryPrices.length >= 5 && Number.isFinite(listing.price)) {
            const q1 = quantile(categoryPrices, 0.25);
            const q3 = quantile(categoryPrices, 0.75);
            const iqr = q3 - q1;
            const lowerBound = Math.max(0, q1 - (1.5 * iqr));
            const upperBound = q3 + (1.5 * iqr);
            if (listing.price < lowerBound || listing.price > upperBound) {
                const distance = listing.price < lowerBound
                    ? lowerBound - listing.price
                    : listing.price - upperBound;
                addSignal(signalsById, listing._id, {
                    key: "price_outlier",
                    label: "Price outside category range",
                    reason: `Price ${listing.price} is outside the ${category} interquartile range (${Math.round(lowerBound)}–${Math.round(upperBound)}).`,
                    score: Math.min(1, distance / (iqr || Math.max(1, q3))),
                });
            }
        }

        const missingFields = [];
        if (!String(listing.title || "").trim()) missingFields.push("title");
        if (!String(listing.description || "").trim()) missingFields.push("description");
        if (!String(listing.location || "").trim()) missingFields.push("location");
        if (!String(listing.country || "").trim()) missingFields.push("country");
        if (!category) missingFields.push("category");
        if (!Number.isFinite(listing.price) || listing.price <= 0) missingFields.push("price");
        if (!getListingImages(listing).length) missingFields.push("photos");
        if (missingFields.length) {
            addSignal(signalsById, listing._id, {
                key: "missing_information",
                label: "Listing information is incomplete",
                reason: `Missing or invalid: ${missingFields.join(", ")}.`,
                score: Math.min(1, missingFields.length / 4),
            });
        }

        const evidenceText = textCategoryEvidence(listing);
        const currentTerms = CATEGORY_TERMS[category] || [];
        const currentEvidence = currentTerms.some((term) => evidenceText.includes(term));
        const otherEvidence = Object.entries(CATEGORY_TERMS)
            .filter(([otherCategory]) => otherCategory !== category)
            .flatMap(([otherCategory, terms]) =>
                terms.filter((term) => evidenceText.includes(term)).map((term) => ({ otherCategory, term }))
            );
        if (!currentEvidence && otherEvidence.length) {
            const found = otherEvidence[0];
            addSignal(signalsById, listing._id, {
                key: "category_content_mismatch",
                label: "Category may not match the listing text",
                reason: `Category is "${category || "unset"}", while the listing text includes "${found.term}" associated with "${found.otherCategory}".`,
                score: 0.7,
            });
        }

        const listingVectors = imageVectors(features);
        if (features?.textEmbedding?.length && listingVectors.length) {
            const textSimilarities = listingVectors.map((embedding) =>
                vectorSimilarity(features.textEmbedding, embedding)
            );
            const lowestTextSimilarity = Math.min(...textSimilarities);
            if (lowestTextSimilarity < IMAGE_TEXT_SIMILARITY_FLOOR) {
                addSignal(signalsById, listing._id, {
                    key: "image_text_mismatch",
                    label: "A photo may not match the listing details",
                    reason: "At least one photo has low similarity to the listing title and description.",
                    score: Math.min(1, (IMAGE_TEXT_SIMILARITY_FLOOR - lowestTextSimilarity) / IMAGE_TEXT_SIMILARITY_FLOOR),
                });
            }
        }

        const categoryEmbeddings = features?.categoryEmbeddings;
        if (categoryEmbeddings && listingVectors.length && categoryEmbeddings[category]) {
            const hasCategoryMismatch = listingVectors.some((imageEmbedding) => {
                const scores = Object.entries(categoryEmbeddings)
                    .map(([candidateCategory, categoryEmbedding]) => ({
                        category: candidateCategory,
                        similarity: vectorSimilarity(categoryEmbedding, imageEmbedding),
                    }))
                    .sort((left, right) => right.similarity - left.similarity);
                const selectedScore = scores.find((entry) => entry.category === category)?.similarity ?? -1;
                const bestScore = scores[0];
                return bestScore &&
                    bestScore.category !== category &&
                    bestScore.similarity >= IMAGE_CATEGORY_SIMILARITY_FLOOR &&
                    bestScore.similarity - selectedScore >= IMAGE_CATEGORY_MISMATCH_MARGIN;
            });
            if (hasCategoryMismatch) {
                addSignal(signalsById, listing._id, {
                    key: "image_category_mismatch",
                    label: "A photo may not match the selected property category",
                    reason: "At least one photo matches another property category more strongly.",
                    score: 0.7,
                });
            }
        }
    }

    const imageCounts = listings.map((listing) => getListingImages(listing).length);
    const highImageCountThreshold = quantile(imageCounts, 0.95);
    if (highImageCountThreshold !== null && highImageCountThreshold >= 6) {
        for (const listing of listings) {
            const count = getListingImages(listing).length;
            if (count >= highImageCountThreshold && count >= 6) {
                addSignal(signalsById, listing._id, {
                    key: "many_images",
                    label: "Unusually high photo count",
                    reason: `This listing has ${count} photos, at or above the current catalog's 95th-percentile count (${highImageCountThreshold}).`,
                    score: 0.5,
                });
            }
        }
    }

    for (let leftIndex = 0; leftIndex < listings.length; leftIndex += 1) {
        const leftListing = listings[leftIndex];
        const leftId = String(leftListing._id);
        const leftFeature = featuresById.get(leftId);
        for (let rightIndex = leftIndex + 1; rightIndex < listings.length; rightIndex += 1) {
            const rightListing = listings[rightIndex];
            const rightId = String(rightListing._id);
            const rightFeature = featuresById.get(rightId);
            const pairScore = scoreListingPair(leftFeature, rightFeature, leftListing, rightListing);
            if (pairScore.matched) {
                const matchReasons = [];
                if (pairScore.duplicateImage) {
                    matchReasons.push(Number.isFinite(pairScore.hashDistance)
                        ? `Near-duplicate photo hash distance: ${pairScore.hashDistance}/64.`
                        : `High photo embedding similarity: ${pairScore.visualSimilarity.toFixed(3)}.`);
                    addSignal(signalsById, leftListing._id, {
                        key: "duplicate_images",
                        label: "Potential duplicate photos",
                        reason: `A near-duplicate photo match was found with "${rightListing.title || "another listing"}".`,
                        score: Math.max(0, pairScore.similarity),
                    });
                    addSignal(signalsById, rightListing._id, {
                        key: "duplicate_images",
                        label: "Potential duplicate photos",
                        reason: `A near-duplicate photo match was found with "${leftListing.title || "another listing"}".`,
                        score: Math.max(0, pairScore.similarity),
                    });
                } else if (pairScore.similarImage) {
                    matchReasons.push(`Photo embedding similarity: ${pairScore.visualSimilarity.toFixed(3)}.`);
                    addSignal(signalsById, leftListing._id, {
                        key: "similar_images",
                        label: "Visually similar photos",
                        reason: `Visually similar photos were found with "${rightListing.title || "another listing"}".`,
                        score: pairScore.visualSimilarity,
                    });
                    addSignal(signalsById, rightListing._id, {
                        key: "similar_images",
                        label: "Visually similar photos",
                        reason: `Visually similar photos were found with "${leftListing.title || "another listing"}".`,
                        score: pairScore.visualSimilarity,
                    });
                }
                if (pairScore.duplicateListing) {
                    matchReasons.push(`Listing text similarity: ${pairScore.textSimilarity.toFixed(3)}.`);
                    addSignal(signalsById, leftListing._id, {
                        key: "duplicate_listings",
                        label: "Potentially duplicate listing details",
                        reason: `Listing details closely match "${rightListing.title || "another listing"}".`,
                        score: Math.max(pairScore.textSimilarity, pairScore.duplicateListing ? 0.9 : 0),
                    });
                    addSignal(signalsById, rightListing._id, {
                        key: "duplicate_listings",
                        label: "Potentially duplicate listing details",
                        reason: `Listing details closely match "${leftListing.title || "another listing"}".`,
                        score: Math.max(pairScore.textSimilarity, pairScore.duplicateListing ? 0.9 : 0),
                    });
                }
                const reason = matchReasons.join(" ");
                relatedById.get(leftId).set(rightId, {
                    listingId: rightListing._id,
                    similarity: Math.max(0, pairScore.similarity),
                    reason,
                });
                relatedById.get(rightId).set(leftId, {
                    listingId: leftListing._id,
                    similarity: Math.max(0, pairScore.similarity),
                    reason,
                });
            }
        }
    }

    const reviews = [];
    for (const [listingId, signals] of signalsById) {
        if (!signals.length || !listingById.has(listingId)) {
            continue;
        }
        const riskScore = Math.min(100, Math.round(
            signals.reduce((score, signal) => score + (SIGNAL_WEIGHTS[signal.key] * signal.score), 0)
        ));
        reviews.push({
            listingId: listingById.get(listingId)._id,
            flagged: true,
            signals,
            riskScore,
            priority: riskScore >= 60 ? "High" : riskScore >= 30 ? "Medium" : "Low",
            relatedListings: [...relatedById.get(listingId).values()],
        });
    }
    return reviews;
}

function analyzeHostListing(candidate, existingListings, featuresById, candidateFeature) {
    const candidateId = String(candidate._id || "host-check-candidate");
    const draft = { ...candidate, _id: candidateId };
    const allListings = [...existingListings, draft];
    const allFeatures = new Map(featuresById);
    allFeatures.set(candidateId, candidateFeature);
    const review = analyzeListingTrust(allListings, allFeatures)
        .find((entry) => String(entry.listingId) === candidateId);
    const matchesById = new Map(existingListings.map((listing) => [String(listing._id), listing]));
    const matches = (review?.relatedListings || [])
        .map((related) => {
            const listing = matchesById.get(String(related.listingId));
            const pairScore = scoreListingPair(
                candidateFeature,
                featuresById.get(String(related.listingId)),
                draft,
                listing
            );
            const matchTypes = [];
            if (pairScore.duplicateImage) matchTypes.push("Potential duplicate photo");
            else if (pairScore.similarImage) matchTypes.push("Visually similar photo");
            if (pairScore.duplicateListing) matchTypes.push("Potentially duplicate listing details");
            return listing ? {
                listing,
                similarity: related.similarity,
                reason: related.reason,
                matchTypes,
                sameHost: String(listing.owner) === String(candidate.owner),
            } : null;
        })
        .filter(Boolean)
        .sort((left, right) => right.similarity - left.similarity);

    return {
        signals: review?.signals || [],
        matches,
        riskScore: review?.riskScore || 0,
        priority: review?.priority || "Low",
        warnings: review?.signals.length || 0,
    };
}

module.exports = {
    analyzeListingTrust,
    analyzeHostListing,
    DUPLICATE_PHASH_DISTANCE,
    DUPLICATE_VISUAL_SIMILARITY,
    DUPLICATE_TEXT_SIMILARITY,
    IMAGE_CATEGORY_SIMILARITY_FLOOR,
    IMAGE_TEXT_SIMILARITY_FLOOR,
    getCategoryImagePrompt,
    getCategoryImagePrompts,
    quantile,
    scoreListingPair,
};
