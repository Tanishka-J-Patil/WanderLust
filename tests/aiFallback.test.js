const assert = require("node:assert/strict");
const test = require("node:test");
const Listing = require("../models/listing");
const aiClient = require("../utils/aiClient");
const aiSearch = require("../utils/aiSearch");

test("AIServiceError renders standard keyword matches instead of failing search", async (t) => {
    const candidate = { _id: "candidate", title: "Mountain cabin", location: "Manali", country: "India" };
    const fallback = { _id: "fallback", title: "Mountain guest room", location: "Manali", country: "India" };
    const findFilters = [];
    let rendered;
    const previousMapToken = process.env.MAP_TOKEN;
    process.env.MAP_TOKEN = "pk.eyJ1IjoiZGVtbyJ9.fake";
    t.after(() => {
        if (previousMapToken === undefined) {
            delete process.env.MAP_TOKEN;
        } else {
            process.env.MAP_TOKEN = previousMapToken;
        }
    });

    t.mock.method(aiClient, "encodeText", async () => {
        throw new aiClient.AIServiceError("Cloudflare Workers AI is unavailable.");
    });
    t.mock.method(aiSearch, "ensureListingAI", async (listing) => ({
        listingId: listing._id,
    }));
    t.mock.method(Listing, "distinct", async () => []);
    t.mock.method(Listing, "find", (filter) => {
        findFilters.push(filter);
        if (findFilters.length === 1) {
            return { lean: async () => [candidate] };
        }
        return Promise.resolve([fallback]);
    });

    const controller = require("../controllers/listing");
    const response = {
        statusCode: null,
        status(code) {
            this.statusCode = code;
            return this;
        },
        render(view, data) {
            rendered = { view, data };
            return this;
        },
    };

    await controller.aiSearch({ body: { query: "mountain" } }, response);

    assert.equal(response.statusCode, 200);
    assert.equal(rendered.view, "./listings/index.ejs");
    assert.deepEqual(rendered.data.all_Listing, [fallback]);
    assert.match(rendered.data.aiSearch.error, /standard keyword matches/);
    assert.equal(findFilters.length, 2);
});
