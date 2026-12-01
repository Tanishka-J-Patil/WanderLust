const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const ejs = require("ejs");
const sharp = require("sharp");
const Listing = require("../models/listing");
const aiClient = require("../utils/aiClient");
const aiSearch = require("../utils/aiSearch");

function makeResponse() {
    return {
        rendered: null,
        render(view, locals) {
            this.rendered = { view, locals };
            return this;
        },
        redirectPath: null,
        redirect(path) {
            this.redirectPath = path;
            return this;
        },
    };
}

function mockCatalog(t, listings) {
    t.mock.method(Listing, "find", () => ({
        lean: async () => listings,
    }));
    t.mock.method(aiSearch, "ensureListingAI", async (listing) => ({
        listingId: listing._id,
        textEmbedding: [1, 0],
        imageEmbedding: [],
        galleryEmbeddings: [],
        imagePerceptualHashes: [],
    }));
    t.mock.method(aiSearch, "ensureListingPerceptualHashes", async () => []);
}

test("host check analyzes the draft against the full catalog without saving it", async (t) => {
    const sameHost = {
        _id: "existing-same-host",
        owner: "host-1",
        title: "Lakeside Forest Glamping",
        description: "Peaceful forest tent by the lake.",
        location: "Rishikesh",
        country: "India",
        category: "camping",
        price: 2800,
        image: { url: "https://res.cloudinary.com/demo/image/upload/stay.jpg" },
    };
    const otherHost = {
        ...sameHost,
        _id: "existing-other-host",
        owner: "host-2",
    };
    mockCatalog(t, [sameHost, otherHost]);
    t.mock.method(aiClient, "encodeListingText", async () => [1, 0]);
    t.mock.method(aiClient, "encodeTexts", async (texts) => texts.map(() => [1, 0]));
    const listingUpdateMock = t.mock.method(Listing, "findByIdAndUpdate", async () => {
        throw new Error("Host AI checks must not update Listing documents.");
    });
    const listingSaveMock = t.mock.method(Listing.prototype, "save", async () => {
        throw new Error("Host AI checks must not save Listing documents.");
    });
    const listingCreateMock = t.mock.method(Listing, "create", async () => {
        throw new Error("Host AI checks must not create Listing documents.");
    });

    const controller = require("../controllers/hostAi");
    const response = makeResponse();
    await controller.checkListing({
        body: {
            listing: {
                title: sameHost.title,
                description: sameHost.description,
                location: sameHost.location,
                country: sameHost.country,
                category: sameHost.category,
                price: String(sameHost.price),
            },
        },
        params: {},
        files: {},
        user: { _id: "host-1" },
        flash() {},
    }, response);

    assert.equal(response.rendered.view, "listings/new.ejs");
    assert.equal(response.rendered.locals.hostCheck.matches.length, 2);
    assert.equal(response.rendered.locals.hostCheck.matches.filter((match) => match.sameHost).length, 1);
    assert.ok(response.rendered.locals.hostCheck.signals.some((signal) => signal.key === "duplicate_listings"));
    assert.equal(listingUpdateMock.mock.callCount(), 0);
    assert.equal(listingSaveMock.mock.callCount(), 0);
    assert.equal(listingCreateMock.mock.callCount(), 0);
});

test("host check falls back to keyword-only matches when Cloudflare is unavailable", async (t) => {
    const existing = {
        _id: "existing",
        owner: "host-2",
        title: "Quiet Lakeside Forest Camp",
        location: "Rishikesh",
        country: "India",
        image: { url: "https://res.cloudinary.com/demo/image/upload/stay.jpg" },
    };
    mockCatalog(t, [existing]);
    t.mock.method(aiClient, "encodeListingText", async () => {
        throw new aiClient.AIServiceError("Cloudflare Workers AI is unavailable.");
    });

    const controller = require("../controllers/hostAi");
    const response = makeResponse();
    t.mock.method(aiClient, "encodeTexts", async (texts) => texts.map(() => [1, 0]));
    await controller.checkListing({
        body: {
            listing: {
                title: "Quiet Lakeside Forest Camp",
                description: "Tent by the lake",
            },
        },
        params: {},
        files: {},
        user: { _id: "host-1" },
        flash() {},
    }, response);

    const hostCheck = response.rendered.locals.hostCheck;
    assert.match(hostCheck.error, /unavailable right now/i);
    assert.deepEqual(hostCheck.signals, []);
    assert.equal(hostCheck.matches.length, 1);
    assert.equal(hostCheck.matches[0].matchTypes[0], "Keyword overlap (AI unavailable)");
});

test("host check compares uploaded photos with the selected category embedding", async (t) => {
    mockCatalog(t, []);
    t.mock.method(aiClient, "encodeListingText", async () => [1, 0]);
    const categoryTextMock = t.mock.method(aiClient, "encodeTexts", async (texts) =>
        texts.map((text) => text.includes("dome-shaped geodesic accommodation") ? [1, 0] : [0, 1])
    );
    t.mock.method(aiClient, "encodeImage", async () => [0, 1]);
    const uploadedImage = await sharp({
        create: {
            width: 24,
            height: 24,
            channels: 3,
            background: { r: 0, g: 80, b: 180 },
        },
    }).png().toBuffer();

    delete require.cache[require.resolve("../controllers/hostAi")];
    const controller = require("../controllers/hostAi");
    const response = makeResponse();
    await controller.checkListing({
        body: {
            listing: {
                title: "Geodesic Dome Stay",
                description: "A peaceful dome stay in the mountains.",
                location: "Munnar",
                country: "India",
                category: "domes",
                price: "4500",
            },
        },
        params: {},
        files: { image: [{ buffer: uploadedImage, originalname: "houseboat.png" }] },
        user: { _id: "host-1" },
        flash() {},
    }, response);

    const hostCheck = response.rendered.locals.hostCheck;
    assert.ok(categoryTextMock.mock.calls[0].arguments[0]
        .some((prompt) => /dome-shaped geodesic accommodation/i.test(prompt)));
    assert.ok(hostCheck.warnings.includes("The uploaded photo may not match the selected property category."));
    assert.ok(hostCheck.warnings.includes("The uploaded photo may not match your listing details."));
    assert.equal(hostCheck.hasIssues, true);
});

test("host check renders concise Bootstrap alerts and photo matches", () => {
    const template = fs.readFileSync(
        path.join(__dirname, "..", "views", "listings", "_hostAiCheck.ejs"),
        "utf8"
    );
    const warning = ejs.render(template, {
        hostCheck: {
            hasIssues: true,
            warnings: ["Similar or duplicate photo found in another listing."],
            matches: [{
                matchTypes: ["Potential duplicate photo"],
                listing: {
                    _id: "existing",
                    title: "Lakeside Dome",
                    location: "Munnar",
                    country: "India",
                    image: { url: "https://example.test/lakeside.jpg" },
                },
            }],
        },
    });
    const success = ejs.render(template, {
        hostCheck: { hasIssues: false, warnings: [], matches: [] },
    });

    assert.match(warning, /alert-danger/);
    assert.match(warning, /Listing needs attention/);
    assert.match(warning, /Lakeside Dome/);
    assert.match(warning, /Munnar, India/);
    assert.match(warning, /Please replace this photo or review your listing/);
    assert.doesNotMatch(warning, /Similarity:|RRF|embedding|hash distance/i);
    assert.match(success, /alert-success/);
    assert.match(success, /Listing check passed/);
    assert.match(success, /No major issues found\. You can continue publishing your listing\./);
});

test("public listing cards do not expose internal AI ranking details", () => {
    const template = fs.readFileSync(
        path.join(__dirname, "..", "views", "listings", "index.ejs"),
        "utf8"
    );

    assert.doesNotMatch(template, /AI rank|RRF score|aiMatch\.explanation|similarity score/i);
});
