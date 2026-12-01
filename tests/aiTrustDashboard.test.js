const assert = require("node:assert/strict");
const test = require("node:test");
const { summarizeScan } = require("../controllers/aiAdmin");

test("admin dashboard totals are summarized from actual latest-scan records", () => {
    const records = [
        {
            listingId: "a",
            flagged: true,
            status: "Pending",
            signals: [
                { key: "duplicate_images" },
                { key: "price_outlier" },
                { key: "image_text_mismatch" },
            ],
            relatedListings: [{ listingId: "b" }],
            analyzedAt: new Date("2026-11-30T00:00:00Z"),
        },
        {
            listingId: "b",
            flagged: true,
            status: "Escalated",
            signals: [{ key: "similar_images" }, { key: "duplicate_listings" }],
            relatedListings: [{ listingId: "a" }],
            analyzedAt: new Date("2026-11-30T00:00:00Z"),
        },
        {
            listingId: "c",
            flagged: false,
            status: "Pending",
            signals: [],
            relatedListings: [],
            analyzedAt: new Date("2026-11-30T00:00:00Z"),
        },
    ];

    assert.deepEqual(summarizeScan(records, 3, 1), {
        scannedListings: 3,
        duplicateImages: 1,
        similarListings: 1,
        duplicateListings: 1,
        priceAnomalies: 1,
        inconsistencies: 1,
        missingInformation: 0,
        listingsRequiringReview: 2,
        hashFailureCount: 1,
        analyzedAt: records[0].analyzedAt,
    });
});
