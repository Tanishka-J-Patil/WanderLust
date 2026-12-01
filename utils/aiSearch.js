const crypto = require("crypto");
const ListingAI = require("../models/listingAI");
const aiClient = require("./aiClient");
const { perceptualHash } = require("./perceptualHash");
const {
    EMBEDDING_DIMENSIONS,
    EMBEDDING_MODEL_VERSION,
} = aiClient;

const RRF_K = 60;

function normalizeText(value) {
    return String(value || "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, " ")
        .trim();
}

function parseAmount(value) {
    const compact = value.replace(/,/g, "").trim();
    const multiplier = /\s*(?:k|thousand)$/i.test(compact) ? 1000 : 1;
    const number = Number(compact.replace(/\s*(?:k|thousand)$/i, ""));
    return Number.isFinite(number) ? number * multiplier : null;
}

function findBudgetConstraint(query, patterns) {
    const number = "(?:\\d{1,3}(?:,\\d{3})+|\\d+)(?:\\.\\d+)?";
    const amount = `(${number})(?:\\s*(k|thousand))?`;
    const values = [];

    for (const prefix of patterns) {
        const match = String(query || "").match(new RegExp(`\\b${prefix}\\s*(?:₹|rs\\.?|inr)?\\s*${amount}`, "i"));
        if (match) {
            const parsed = parseAmount(`${match[1]}${match[2] ? ` ${match[2]}` : ""}`);
            if (parsed !== null) {
                values.push(parsed);
            }
        }
    }

    return values;
}

function extractPriceConstraints(query) {
    const maximums = findBudgetConstraint(query, [
        "under",
        "below",
        "less than",
        "up to",
        "at most",
        "maximum",
        "max(?:imum)?",
        "not more than",
        "budget(?:\\s+(?:of|is|under|below|up to|at most))?",
    ]);
    const minimums = findBudgetConstraint(query, [
        "above",
        "over",
        "more than",
        "at least",
        "minimum",
        "min(?:imum)?",
        "not less than",
    ]);

    return {
        maxPrice: maximums.length ? Math.min(...maximums) : null,
        minPrice: minimums.length ? Math.max(...minimums) : null,
    };
}

function extractExplicitCategory(query, categories) {
    const normalizedQuery = normalizeText(query);
    const explicitMatch = String(query || "").match(
        /\b(?:category|type)\s*(?::|=|\bis\b)?\s*([a-z]+(?:\s+[a-z]+)?)/i
    );
    const categoryLabelMatch = String(query || "").match(
        /\b([a-z]+(?:\s+[a-z]+)?)\s+category\b/i
    );
    const requested = normalizeText(explicitMatch?.[1] || categoryLabelMatch?.[1] || "");
    if (!requested) {
        return null;
    }

    return categories.find((category) => {
        const normalizedCategory = normalizeText(category);
        return requested === normalizedCategory || normalizedQuery.includes(` ${normalizedCategory} category`);
    }) || null;
}

function findKnownDestinations(query, locations, countries) {
    const normalizedQuery = ` ${normalizeText(query)} `;
    const candidates = new Set();

    for (const value of [...locations, ...countries]) {
        if (typeof value !== "string") {
            continue;
        }
        candidates.add(value.trim());
        for (const part of value.split(",")) {
            if (part.trim().length >= 3) {
                candidates.add(part.trim());
            }
        }
    }

    return [...candidates]
        .filter((candidate) => {
            const normalizedCandidate = normalizeText(candidate);
            return normalizedCandidate.length >= 3 && normalizedQuery.includes(` ${normalizedCandidate} `);
        })
        .sort((left, right) => normalizeText(right).length - normalizeText(left).length);
}

function getListingFingerprints(listing) {
    const text = [
        listing.title,
        listing.description,
        listing.location,
        listing.country,
        listing.category,
        listing.price,
    ].map((value) => String(value || "").trim()).join("\n");
    const coverImage = `${listing.image?.filename || ""}\n${listing.image?.url || ""}`;
    const galleryImages = (listing.images || [])
        .map((image) => `${image.filename || ""}\n${image.url || ""}`)
        .join("\n");
    const image = galleryImages ? `${coverImage}\n${galleryImages}` : coverImage;

    return {
        textFingerprint: crypto.createHash("sha256").update(text).digest("hex"),
        imageFingerprint: crypto.createHash("sha256").update(image).digest("hex"),
    };
}

async function ensureListingAI(listing) {
    const fingerprints = getListingFingerprints(listing);
    const listingId = listing._id;
    const cached = await ListingAI.findOne({ listingId }).lean();
    if (isListingAIFresh(cached, listing, fingerprints)) {
        return cached;
    }

    const embeddings = await aiClient.encodeListing(listing);
    return ListingAI.findOneAndUpdate(
        { listingId },
        {
            $set: {
                listingId,
                ...fingerprints,
                textEmbedding: embeddings.textEmbedding,
                imageEmbedding: embeddings.imageEmbedding || [],
                galleryEmbeddings: embeddings.galleryEmbeddings || [],
                embeddingModelVersion: embeddings.embeddingModelVersion,
                indexedAt: new Date(),
            },
            $unset: {
                sentenceEmbedding: 1,
                clipImageEmbedding: 1,
                clipGalleryEmbeddings: 1,
                sentenceModelVersion: 1,
                clipModelVersion: 1,
            },
        },
        { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }
    ).lean();
}

async function ensureListingPerceptualHashes(listing, cachedFeature) {
    const imageUrls = [
        listing.image?.url,
        ...(listing.images || []).map((image) => image?.url),
    ].filter(Boolean);
    const { imageFingerprint } = getListingFingerprints(listing);
    if (
        cachedFeature?.imageFingerprint === imageFingerprint &&
        Array.isArray(cachedFeature.imagePerceptualHashes) &&
        cachedFeature.imagePerceptualHashes.length === imageUrls.length &&
        cachedFeature.imagePerceptualHashes.every((hash) => /^[a-f0-9]{16}$/i.test(hash))
    ) {
        return cachedFeature.imagePerceptualHashes;
    }

    const hashes = [];
    for (const imageUrl of imageUrls) {
        const image = await aiClient.fetchCloudinaryImage(imageUrl);
        hashes.push(await perceptualHash(image.buffer));
    }

    await ListingAI.updateOne(
        { listingId: listing._id },
        { $set: { imagePerceptualHashes: hashes } }
    );
    return hashes;
}

function isListingAIFresh(cached, listing, fingerprints = getListingFingerprints(listing)) {
    const expectedGalleryCount = (listing.images || []).filter((image) => image?.url).length;
    return Boolean(
        cached &&
        cached.textFingerprint === fingerprints.textFingerprint &&
        cached.imageFingerprint === fingerprints.imageFingerprint &&
        cached.embeddingModelVersion === EMBEDDING_MODEL_VERSION &&
        isValidEmbedding(cached.textEmbedding) &&
        (listing.image?.url
            ? isValidEmbedding(cached.imageEmbedding)
            : !cached.imageEmbedding?.length) &&
        expectedGalleryCount === (cached.galleryEmbeddings || []).length &&
        (cached.galleryEmbeddings || []).every(isValidEmbedding)
    );
}

function isValidEmbedding(embedding) {
    return Array.isArray(embedding) &&
        embedding.length === EMBEDDING_DIMENSIONS &&
        embedding.every((value) => typeof value === "number" && Number.isFinite(value));
}

function scheduleListingAIIndex(listing) {
    ensureListingAI(listing).catch((error) => {
        console.error(`AI indexing failed for listing ${listing._id}:`, error.message);
    });
}

function cosineSimilarity(left, right) {
    if (!Array.isArray(left) || !Array.isArray(right) || left.length === 0 || left.length !== right.length) {
        throw new Error("Embedding dimensions do not match.");
    }

    let dot = 0;
    let leftNorm = 0;
    let rightNorm = 0;
    for (let index = 0; index < left.length; index += 1) {
        dot += left[index] * right[index];
        leftNorm += left[index] * left[index];
        rightNorm += right[index] * right[index];
    }
    if (leftNorm === 0 || rightNorm === 0) {
        throw new Error("Embedding has zero magnitude.");
    }
    return dot / (Math.sqrt(leftNorm) * Math.sqrt(rightNorm));
}

function fuseRankings(rankings) {
    const fused = new Map();
    for (const ranking of rankings) {
        ranking.forEach((entry, index) => {
            const current = fused.get(entry.id) || { id: entry.id, score: 0, signals: {} };
            current.score += 1 / (RRF_K + index + 1);
            current.signals[ranking.signal] = entry.similarity;
            fused.set(entry.id, current);
        });
    }
    return [...fused.values()].sort((left, right) => right.score - left.score);
}

function rankListings({ listings, featuresById, textEmbedding, imageEmbedding }) {
    const rankings = [];
    const addRanking = (signal, queryEmbedding) => {
        if (!queryEmbedding) {
            return;
        }
        const entries = [];
        for (const listing of listings) {
            const feature = featuresById.get(String(listing._id));
            const candidateEmbeddings = [
                feature?.textEmbedding,
                feature?.imageEmbedding,
                ...(feature?.galleryEmbeddings || []),
            ];
            const similarities = candidateEmbeddings
                .filter((embedding) => embedding?.length)
                .map((embedding) => cosineSimilarity(queryEmbedding, embedding));
            if (similarities.length) {
                entries.push({
                    id: String(listing._id),
                    similarity: Math.max(...similarities),
                });
            }
        }
        entries.sort((left, right) => right.similarity - left.similarity);
        rankings.push(Object.assign(entries, { signal }));
    };

    addRanking("semanticText", textEmbedding);
    addRanking("referenceImage", imageEmbedding);
    return fuseRankings(rankings);
}

async function mapWithConcurrency(items, concurrency, callback) {
    const results = new Array(items.length);
    let nextIndex = 0;
    let firstError;
    const workers = Array.from({ length: Math.min(concurrency, items.length) }, async () => {
        while (nextIndex < items.length && !firstError) {
            const currentIndex = nextIndex;
            nextIndex += 1;
            try {
                results[currentIndex] = await callback(items[currentIndex], currentIndex);
            } catch (error) {
                firstError = firstError || error;
            }
        }
    });
    await Promise.all(workers);
    if (firstError) {
        throw firstError;
    }
    return results;
}

module.exports = {
    cosineSimilarity,
    ensureListingAI,
    ensureListingPerceptualHashes,
    extractExplicitCategory,
    extractPriceConstraints,
    findKnownDestinations,
    fuseRankings,
    getListingFingerprints,
    isListingAIFresh,
    isValidEmbedding,
    mapWithConcurrency,
    rankListings,
    scheduleListingAIIndex,
};
