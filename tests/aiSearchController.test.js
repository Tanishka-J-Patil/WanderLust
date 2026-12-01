const assert = require("node:assert/strict");
const test = require("node:test");
const Listing = require("../models/listing");
const aiClient = require("../utils/aiClient");
const aiSearch = require("../utils/aiSearch");

function setupControllerTest(t, listing, feature) {
    const previousMapToken = process.env.MAP_TOKEN;
    process.env.MAP_TOKEN = "pk.eyJ1IjoiZGVtbyJ9.fake";
    t.after(() => {
        if (previousMapToken === undefined) {
            delete process.env.MAP_TOKEN;
        } else {
            process.env.MAP_TOKEN = previousMapToken;
        }
    });

    t.mock.method(Listing, "distinct", async () => []);
    t.mock.method(Listing, "find", () => ({
        lean: async () => [listing],
    }));
    t.mock.method(aiSearch, "ensureListingAI", async () => feature);

    let rendered;
    const response = {
        statusCode: null,
        status(code) {
            this.statusCode = code;
            return this;
        },
        render(view, locals) {
            rendered = { view, locals };
            return this;
        },
    };
    delete require.cache[require.resolve("../controllers/listing")];
    const controller = require("../controllers/listing");
    return { controller, response, getRendered: () => rendered };
}

test("text property search returns AI-ranked listing results", async (t) => {
    t.mock.method(aiClient, "encodeText", async () => [1, 0]);
    const listing = {
        _id: "text-match",
        title: "Quiet mountain guest room",
        location: "Manali",
        country: "India",
        category: "rooms",
    };
    const setup = setupControllerTest(t, listing, {
        listingId: listing._id,
        textEmbedding: [1, 0],
        imageEmbedding: [0, 1],
        galleryEmbeddings: [],
    });

    await setup.controller.aiSearch({ body: { query: "quiet mountain stay" } }, setup.response);

    assert.equal(setup.response.statusCode, 200);
    assert.equal(setup.getRendered().locals.all_Listing[0].title, listing.title);
    assert.equal(setup.getRendered().locals.aiSearch.resultCount, 1);
    assert.equal(setup.getRendered().locals.aiSearch.error, undefined);
});

test("image property search returns visually ranked listing results", async (t) => {
    let encodedImage;
    t.mock.method(aiClient, "encodeImage", async (file) => {
        encodedImage = file;
        return [1, 0];
    });
    const listing = {
        _id: "image-match",
        title: "Lakeside forest camp",
        location: "Rishikesh",
        country: "India",
        category: "camping",
    };
    const setup = setupControllerTest(t, listing, {
        listingId: listing._id,
        textEmbedding: [0, 1],
        imageEmbedding: [1, 0],
        galleryEmbeddings: [],
    });
    await setup.controller.aiSearch({
        body: { query: "" },
        file: { buffer: Buffer.from("reference"), mimetype: "image/png" },
    }, setup.response);

    assert.equal(encodedImage.mimetype, "image/png");
    assert.equal(setup.response.statusCode, 200);
    assert.equal(setup.getRendered().locals.all_Listing[0].title, listing.title);
    assert.equal(setup.getRendered().locals.aiSearch.resultCount, 1);
    assert.equal(setup.getRendered().locals.aiSearch.error, undefined);
});
