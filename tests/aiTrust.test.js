const assert = require("node:assert/strict");
const test = require("node:test");
const {
    analyzeHostListing,
    analyzeListingTrust,
    scoreListingPair,
} = require("../utils/aiTrust");

test("trust analysis reports explainable signals and related duplicate-photo listings", () => {
    const listings = [
        { _id: "a", title: "Farmhouse vineyard stay", description: "Farm and olive grove", category: "farms", price: 100, image: { url: "cover-a" } },
        { _id: "b", title: "Vineyard farm stay", description: "Farmhouse in the olive grove", category: "farms", price: 120, image: { url: "cover-b" } },
        { _id: "c", title: "Farm guest stay", description: "Rural farm", category: "farms", price: 125, image: { url: "cover-c" } },
        { _id: "d", title: "Farm cottage", description: "Olive farm", category: "farms", price: 130, image: { url: "cover-d" } },
        { _id: "e", title: "Farmhouse vineyard", description: "Farm and vineyard", category: "farms", price: 5000, image: { url: "cover-e" } },
    ];
    const featuresById = new Map(listings.map((listing) => [
        listing._id,
        {
            textEmbedding: [0, 1],
            imageEmbedding: [1, 0],
            galleryEmbeddings: [],
            imagePerceptualHashes: [listing._id === "a" || listing._id === "b"
                ? "0000000000000000"
                : `${listing._id.charCodeAt(0).toString(16).padStart(16, "0")}`],
        },
    ]));

    const reviews = analyzeListingTrust(listings, featuresById);
    const reviewA = reviews.find((review) => String(review.listingId) === "a");
    const reviewE = reviews.find((review) => String(review.listingId) === "e");

    assert.ok(reviewA.signals.some((signal) => signal.key === "duplicate_images"));
    assert.ok(reviewA.signals.some((signal) => signal.key === "image_text_mismatch"));
    assert.ok(reviewA.relatedListings.some((related) => String(related.listingId) === "b"));
    assert.ok(reviewE.signals.some((signal) => signal.key === "price_outlier"));
    assert.ok(["Low", "Medium", "High"].includes(reviewE.priority));
});

test("duplicate scoring uses perceptual hash distance and safe defaults for missing images", () => {
    const near = scoreListingPair(
        { imagePerceptualHashes: ["0000000000000000"] },
        { imagePerceptualHashes: ["0000000000000001"] }
    );
    const missing = scoreListingPair({}, {});

    assert.equal(near.hashDistance, 1);
    assert.equal(near.matched, true);
    assert.equal(missing.matched, false);
});

test("host check returns cross-host and same-host duplicate candidates with explainable match types", () => {
    const candidate = {
        _id: "draft",
        owner: "host-a",
        title: "Lakeside Forest Glamping",
        description: "A peaceful forest tent beside the lake.",
        location: "Rishikesh",
        country: "India",
        category: "camping",
        price: 2800,
        image: { url: "memory://draft-cover" },
    };
    const existing = [
        {
            _id: "same-host",
            owner: "host-a",
            title: "Lakeside Forest Glamping",
            description: "A peaceful forest tent beside the lake.",
            location: "Rishikesh",
            country: "India",
            category: "camping",
            price: 2800,
            image: { url: "cloudinary://same-host" },
        },
        {
            _id: "other-host",
            owner: "host-b",
            title: "Forest Tent by the Lake",
            description: "Quiet camping near Rishikesh.",
            location: "Rishikesh",
            country: "India",
            category: "camping",
            price: 3000,
            image: { url: "cloudinary://other-host" },
        },
    ];
    const featuresById = new Map([
        ["same-host", {
            textEmbedding: [1, 0],
            imageEmbedding: [1, 0],
            galleryEmbeddings: [],
            imagePerceptualHashes: ["0000000000000000"],
        }],
        ["other-host", {
            textEmbedding: [0.95, 0.05],
            imageEmbedding: [0.99, 0.01],
            galleryEmbeddings: [],
            imagePerceptualHashes: ["0000000000000001"],
        }],
    ]);

    const result = analyzeHostListing(candidate, existing, featuresById, {
        textEmbedding: [1, 0],
        imageEmbedding: [1, 0],
        galleryEmbeddings: [],
        imagePerceptualHashes: ["0000000000000000"],
    });

    assert.equal(result.matches.length, 2);
    assert.equal(result.matches.find((match) => match.listing._id === "same-host").sameHost, true);
    assert.equal(result.matches.find((match) => match.listing._id === "other-host").sameHost, false);
    assert.ok(result.matches.every((match) => match.matchTypes.includes("Potential duplicate photo")));
    assert.ok(result.signals.some((signal) => signal.key === "duplicate_listings"));
});

test("trust analysis reports missing listing information as a review signal", () => {
    const reviews = analyzeListingTrust(
        [{ _id: "incomplete", title: "Stay", price: 0 }],
        new Map([["incomplete", { textEmbedding: [], imageEmbedding: [], galleryEmbeddings: [] }]])
    );

    assert.deepEqual(reviews[0].signals.find((signal) => signal.key === "missing_information").reason,
        "Missing or invalid: description, location, country, category, price, photos.");
});

test("host check flags category and listing-content mismatches for an uploaded photo", () => {
    const candidate = {
        _id: "dome-draft",
        title: "Geodesic Dome Stay",
        description: "A peaceful dome stay in the mountains.",
        location: "Munnar",
        country: "India",
        category: "domes",
        price: 4500,
        image: { url: "memory://uploaded-houseboat" },
    };
    const result = analyzeHostListing(candidate, [], new Map(), {
        textEmbedding: [1, 0],
        categoryEmbeddings: {
            domes: [1, 0],
            boats: [0, 1],
        },
        imageEmbedding: [0, 1],
        galleryEmbeddings: [],
        imagePerceptualHashes: [],
    });

    assert.ok(result.signals.some((signal) => signal.key === "image_category_mismatch"));
    assert.ok(result.signals.some((signal) => signal.key === "image_text_mismatch"));
});

test("host check does not flag category or content when photo embeddings agree", () => {
    const candidate = {
        _id: "dome-draft",
        title: "Geodesic Dome Stay",
        description: "A peaceful dome stay in the mountains.",
        location: "Munnar",
        country: "India",
        category: "domes",
        price: 4500,
        image: { url: "memory://uploaded-dome" },
    };
    const result = analyzeHostListing(candidate, [], new Map(), {
        textEmbedding: [1, 0],
        categoryEmbeddings: {
            domes: [1, 0],
            boats: [0, 1],
        },
        imageEmbedding: [0.98, 0.02],
        galleryEmbeddings: [],
        imagePerceptualHashes: [],
    });

    assert.deepEqual(result.signals, []);
});
