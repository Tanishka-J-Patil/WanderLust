const assert = require("node:assert/strict");
const test = require("node:test");
const Listing = require("../models/listing");
const {
    cosineSimilarity,
    extractExplicitCategory,
    extractPriceConstraints,
    findKnownDestinations,
    fuseRankings,
    getListingFingerprints,
    isListingAIFresh,
    isValidEmbedding,
    mapWithConcurrency,
    rankListings,
} = require("../utils/aiSearch");
const {
    EMBEDDING_DIMENSIONS,
    EMBEDDING_MODEL_VERSION,
} = require("../utils/aiClient");

test("listing schema keeps the cover image and optional gallery as separate fields", () => {
    const listing = new Listing({
        title: "Test stay",
        image: { url: "https://example.com/cover.jpg", filename: "cover" },
        images: [{ url: "https://example.com/gallery.jpg", filename: "gallery" }],
    });

    assert.equal(listing.image.url, "https://example.com/cover.jpg");
    assert.equal(listing.images.length, 1);
    assert.equal(listing.images[0].url, "https://example.com/gallery.jpg");

    const coverOnly = getListingFingerprints({ image: listing.image });
    const withGallery = getListingFingerprints({
        image: listing.image,
        images: listing.images,
    });
    assert.notEqual(coverOnly.imageFingerprint, withGallery.imageFingerprint);
    assert.notEqual(
        getListingFingerprints({ title: "Test stay", price: 1800 }).textFingerprint,
        getListingFingerprints({ title: "Test stay", price: 2200 }).textFingerprint
    );
});

test("visual ranking considers gallery embeddings as well as the cover", () => {
    const ranked = rankListings({
        listings: [{ _id: "listing-a" }, { _id: "listing-b" }],
        featuresById: new Map([
            ["listing-a", { textEmbedding: [-1, 0], imageEmbedding: [-1, 0], galleryEmbeddings: [[1, 0]] }],
            ["listing-b", { textEmbedding: [0, -1], imageEmbedding: [0, 1], galleryEmbeddings: [] }],
        ]),
        imageEmbedding: [1, 0],
    });

    assert.equal(ranked[0].id, "listing-a");
    assert.equal(ranked[0].signals.referenceImage, 1);
});

test("the shared embedding space ranks text queries against listing images", () => {
    const ranked = rankListings({
        listings: [{ _id: "listing-a" }, { _id: "listing-b" }],
        featuresById: new Map([
            ["listing-a", { textEmbedding: [0, 1], imageEmbedding: [1, 0], galleryEmbeddings: [] }],
            ["listing-b", { textEmbedding: [-1, 0], imageEmbedding: [0, -1], galleryEmbeddings: [] }],
        ]),
        textEmbedding: [1, 0],
    });

    assert.equal(ranked[0].id, "listing-a");
    assert.equal(ranked[0].signals.semanticText, 1);
});

test("old model vectors are stale and cached vectors require 768 finite values", () => {
    const listing = {
        _id: "listing-a",
        title: "Test stay",
        image: { url: "https://res.cloudinary.com/demo/image/upload/cover.jpg" },
        images: [{ url: "https://res.cloudinary.com/demo/image/upload/gallery.jpg" }],
    };
    const fingerprints = getListingFingerprints(listing);
    const vector = Array(EMBEDDING_DIMENSIONS).fill(0.25);
    const currentFeature = {
        ...fingerprints,
        embeddingModelVersion: EMBEDDING_MODEL_VERSION,
        textEmbedding: vector,
        imageEmbedding: vector,
        galleryEmbeddings: [vector],
    };
    const oldFeature = {
        ...fingerprints,
        sentenceModelVersion: "sentence-transformers/all-MiniLM-L6-v2",
        clipModelVersion: "openai/clip-vit-base-patch32",
        sentenceEmbedding: Array(384).fill(0.25),
        clipImageEmbedding: Array(512).fill(0.25),
    };

    assert.equal(isListingAIFresh(currentFeature, listing, fingerprints), true);
    assert.equal(isListingAIFresh(oldFeature, listing, fingerprints), false);
    assert.equal(isValidEmbedding(vector), true);
    assert.equal(isValidEmbedding(Array(384).fill(0.25)), false);
    assert.equal(isValidEmbedding([...vector.slice(0, -1), Number.NaN]), false);
});

test("extracts budget ceilings and floors without mixing regex captures", () => {
    assert.deepEqual(extractPriceConstraints("a stay below ₹3,000"), {
        minPrice: null,
        maxPrice: 3000,
    });
    assert.deepEqual(extractPriceConstraints("above 500 and up to 2.5k"), {
        minPrice: 500,
        maxPrice: 2500,
    });
});

test("extracts explicit categories and only known destinations", () => {
    const categories = ["rooms", "iconic cities", "camping"];
    assert.equal(extractExplicitCategory("category: iconic cities", categories), "iconic cities");
    assert.equal(extractExplicitCategory("a peaceful camping category stay", categories), "camping");
    assert.deepEqual(
        findKnownDestinations("quiet stay in Ojai, California", ["Ojai, California"], ["USA"]),
        ["Ojai, California", "California", "Ojai"]
    );
});

test("cosine similarity validates dimensions and reciprocal rank fusion combines rankings", () => {
    assert.equal(cosineSimilarity([1, 0], [1, 0]), 1);
    assert.throws(() => cosineSimilarity([1], [1, 0]), /dimensions do not match/);

    const textRanking = Object.assign(
        [{ id: "listing-a", similarity: 0.9 }, { id: "listing-b", similarity: 0.7 }],
        { signal: "semanticText" }
    );
    const imageRanking = Object.assign(
        [{ id: "listing-b", similarity: 0.8 }, { id: "listing-a", similarity: 0.6 }],
        { signal: "referenceImage" }
    );
    const fused = fuseRankings([textRanking, imageRanking]);
    assert.deepEqual(fused.map((entry) => entry.id), ["listing-a", "listing-b"]);
    assert.equal(fused[0].signals.semanticText, 0.9);
    assert.equal(fused[0].signals.referenceImage, 0.6);
});

test("indexing stops scheduling new work after a provider failure", async () => {
    const visited = [];
    await assert.rejects(
        mapWithConcurrency([0, 1, 2, 3], 1, async (item) => {
            visited.push(item);
            if (item === 1) {
                throw new Error("quota exhausted");
            }
            return item;
        }),
        /quota exhausted/
    );
    assert.deepEqual(visited, [0, 1]);
});
