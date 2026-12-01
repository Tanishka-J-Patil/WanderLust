const assert = require("node:assert/strict");
const test = require("node:test");
const AITrustReview = require("../models/aiTrustReview");
const Listing = require("../models/listing");
const aiSearch = require("../utils/aiSearch");

test("admin scan persists actual per-listing results for flagged and unflagged listings", async (t) => {
    const listings = [
        {
            _id: "duplicate-a",
            title: "Quiet guest room",
            description: "A peaceful guest room with a garden view.",
            location: "Ojai",
            country: "USA",
            category: "rooms",
            price: 1800,
            image: { url: "https://res.cloudinary.com/demo/image/upload/a.jpg" },
        },
        {
            _id: "duplicate-b",
            title: "Quiet guest room",
            description: "A peaceful guest room with a garden view.",
            location: "Ojai",
            country: "USA",
            category: "rooms",
            price: 1800,
            image: { url: "https://res.cloudinary.com/demo/image/upload/b.jpg" },
        },
        {
            _id: "distinct",
            title: "Mountain guest room",
            description: "A quiet mountain guest room overlooking the valley.",
            location: "Manali",
            country: "India",
            category: "rooms",
            price: 1800,
            image: { url: "https://res.cloudinary.com/demo/image/upload/c.jpg" },
        },
    ];
    const featuresById = new Map([
        ["duplicate-a", {
            listingId: "duplicate-a",
            textEmbedding: [1, 0],
            imageEmbedding: [1, 0],
            galleryEmbeddings: [],
            imagePerceptualHashes: ["0000000000000000"],
        }],
        ["duplicate-b", {
            listingId: "duplicate-b",
            textEmbedding: [1, 0],
            imageEmbedding: [1, 0],
            galleryEmbeddings: [],
            imagePerceptualHashes: ["0000000000000000"],
        }],
        ["distinct", {
            listingId: "distinct",
            textEmbedding: [0, 1],
            imageEmbedding: [0, 1],
            galleryEmbeddings: [],
            imagePerceptualHashes: ["ffffffffffffffff"],
        }],
    ]);

    t.mock.method(Listing, "find", () => ({ lean: async () => listings }));
    t.mock.method(aiSearch, "ensureListingAI", async (listing) => featuresById.get(String(listing._id)));
    t.mock.method(aiSearch, "ensureListingPerceptualHashes", async (_listing, feature) =>
        feature.imagePerceptualHashes
    );
    t.mock.method(AITrustReview, "find", () => ({
        select() {
            return this;
        },
        lean: async () => [],
    }));
    const persistedResults = [];
    t.mock.method(AITrustReview, "updateOne", async (_filter, update) => {
        persistedResults.push(update.$set);
        return { acknowledged: true };
    });

    delete require.cache[require.resolve("../controllers/aiAdmin")];
    const controller = require("../controllers/aiAdmin");
    const flashes = [];
    const response = {
        redirectPath: null,
        redirect(path) {
            this.redirectPath = path;
            return this;
        },
    };

    await controller.scanReviews({ flash: (...args) => flashes.push(args) }, response);

    assert.equal(response.redirectPath, "/ai/review");
    assert.equal(persistedResults.length, 3);
    assert.equal(persistedResults.filter((record) => record.flagged).length, 2);
    assert.equal(persistedResults.filter((record) => !record.flagged).length, 1);
    assert.ok(persistedResults.every((record) => record.analyzedAt instanceof Date));
    assert.match(flashes.find(([type]) => type === "success")[1], /3 listings scanned/);
    assert.match(flashes.find(([type]) => type === "success")[1], /No automatic enforcement/);
});
