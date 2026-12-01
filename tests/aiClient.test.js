const assert = require("node:assert/strict");
const { EventEmitter } = require("node:events");
const test = require("node:test");
const https = require("node:https");
const dns = require("node:dns").promises;
const {
    AIServiceError,
    EMBEDDING_DIMENSIONS,
    EMBEDDING_MODEL_ID,
    buildListingText,
    buildQueryText,
    encodeImage,
    encodeListingText,
    encodeText,
    encodeTexts,
    fetchCloudinaryImage,
    getCloudinaryJpegUrl,
    isPublicIPv4,
    parseCloudinaryImageUrl,
} = require("../utils/aiClient");

const TEST_ACCOUNT_ID = "0123456789abcdef0123456789abcdef";
const TEST_API_TOKEN = "test-token";
const VECTOR = Array(EMBEDDING_DIMENSIONS).fill(0.125);

function setCloudflareCredentials(t, accountId = TEST_ACCOUNT_ID, apiToken = TEST_API_TOKEN) {
    const previousAccountId = process.env.CLOUDFLARE_ACCOUNT_ID;
    const previousApiToken = process.env.CLOUDFLARE_API_TOKEN;
    process.env.CLOUDFLARE_ACCOUNT_ID = accountId;
    process.env.CLOUDFLARE_API_TOKEN = apiToken;
    t.after(() => {
        if (previousAccountId === undefined) {
            delete process.env.CLOUDFLARE_ACCOUNT_ID;
        } else {
            process.env.CLOUDFLARE_ACCOUNT_ID = previousAccountId;
        }
        if (previousApiToken === undefined) {
            delete process.env.CLOUDFLARE_API_TOKEN;
        } else {
            process.env.CLOUDFLARE_API_TOKEN = previousApiToken;
        }
    });
}

function cloudflareResponse({
    status = 200,
    success = true,
    model = EMBEDDING_MODEL_ID,
    embedding = VECTOR,
    errors = [],
} = {}) {
    return {
        ok: status >= 200 && status < 300,
        status,
        json: async () => ({
            success,
            errors,
            result: {
                model,
                data: [{ index: 0, embedding }],
            },
        }),
    };
}

test("text queries use the search-result prefix and server-side Cloudflare credentials", async (t) => {
    setCloudflareCredentials(t);
    let requestUrl;
    let requestOptions;
    t.mock.method(globalThis, "fetch", async (url, options) => {
        requestUrl = url;
        requestOptions = options;
        return cloudflareResponse();
    });

    const embedding = await encodeText("quiet mountain stay");

    assert.equal(embedding.length, EMBEDDING_DIMENSIONS);
    assert.equal(requestUrl, `https://api.cloudflare.com/client/v4/accounts/${TEST_ACCOUNT_ID}/ai/run/${EMBEDDING_MODEL_ID}`);
    assert.equal(requestOptions.headers.Authorization, `Bearer ${TEST_API_TOKEN}`);
    assert.deepEqual(JSON.parse(requestOptions.body), {
        input: [buildQueryText("quiet mountain stay")],
        dimensions: EMBEDDING_DIMENSIONS,
    });
    assert.equal(buildListingText({ title: "Guest room", description: "Garden view" })
        .startsWith("task: search result | title: Guest room | text: "), true);
});

test("category comparison prompts use one batched Cloudflare embedding request", async (t) => {
    setCloudflareCredentials(t);
    let requestBody;
    t.mock.method(globalThis, "fetch", async (_url, options) => {
        requestBody = JSON.parse(options.body);
        return {
            ok: true,
            status: 200,
            json: async () => ({
                success: true,
                result: {
                    model: EMBEDDING_MODEL_ID,
                    data: [
                        { index: 0, embedding: VECTOR },
                        { index: 1, embedding: VECTOR },
                    ],
                },
            }),
        };
    });

    const embeddings = await encodeTexts(["dome accommodation photo", "houseboat photo"]);

    assert.equal(embeddings.length, 2);
    assert.deepEqual(requestBody.input, [
        buildQueryText("dome accommodation photo"),
        buildQueryText("houseboat photo"),
    ]);
});

test("listing embeddings use the matching search-result document prefix", async (t) => {
    setCloudflareCredentials(t);
    let requestBody;
    t.mock.method(globalThis, "fetch", async (_url, options) => {
        requestBody = JSON.parse(options.body);
        return cloudflareResponse();
    });

    await encodeListingText({
        title: "Lakeside retreat",
        description: "A quiet forest stay",
        location: "Rishikesh",
        country: "India",
        category: "camping",
        price: 2800,
    });

    assert.deepEqual(requestBody.input, [
        "task: search result | title: Lakeside retreat | text: A quiet forest stay\nLocation: Rishikesh\nCountry: India\nCategory: camping\nPrice: 2800",
    ]);
});

test("reference images are sent to the same embedding model as base64 data URIs", async (t) => {
    setCloudflareCredentials(t);
    let requestBody;
    t.mock.method(globalThis, "fetch", async (_url, options) => {
        requestBody = JSON.parse(options.body);
        return cloudflareResponse();
    });

    const embedding = await encodeImage({
        buffer: Buffer.from("image-data"),
        mimetype: "image/png",
    });

    assert.equal(embedding.length, EMBEDDING_DIMENSIONS);
    assert.equal(
        requestBody.messages[0][0].content[0].image_url.url,
        `data:image/png;base64,${Buffer.from("image-data").toString("base64")}`
    );
});

test("rejects incorrect model identities, dimensions, and non-finite vector values", async (t) => {
    setCloudflareCredentials(t);
    t.mock.method(globalThis, "fetch", async () => cloudflareResponse({ model: "another-model" }));
    await assert.rejects(encodeText("test"), AIServiceError);

    t.mock.restoreAll();
    t.mock.method(globalThis, "fetch", async () => cloudflareResponse({ embedding: [1, 2, 3] }));
    await assert.rejects(encodeText("test"), /768 finite numbers/);

    t.mock.restoreAll();
    t.mock.method(globalThis, "fetch", async () => cloudflareResponse({
        embedding: [...VECTOR.slice(0, -1), Number.POSITIVE_INFINITY],
    }));
    await assert.rejects(encodeText("test"), /768 finite numbers/);
});

test("provider quota errors and missing credentials become AIServiceError", async (t) => {
    setCloudflareCredentials(t);
    t.mock.method(globalThis, "fetch", async () => cloudflareResponse({
        status: 429,
        success: false,
        errors: [{ message: "Workers AI daily quota exceeded." }],
    }));
    await assert.rejects(encodeText("test"), (error) =>
        error instanceof AIServiceError && /429/.test(error.message) && /quota/.test(error.message)
    );

    t.mock.restoreAll();
    delete process.env.CLOUDFLARE_API_TOKEN;
    const fetchMock = t.mock.method(globalThis, "fetch", async () => {
        throw new Error("Fetch should not run without credentials.");
    });
    await assert.rejects(encodeText("test"), AIServiceError);
    assert.equal(fetchMock.mock.callCount(), 0);
});

test("Cloudinary image URLs and resolved addresses are constrained to public HTTPS sources", () => {
    assert.equal(
        parseCloudinaryImageUrl("https://res.cloudinary.com/demo/image/upload/stay.jpg").hostname,
        "res.cloudinary.com"
    );
    assert.throws(() => parseCloudinaryImageUrl("http://res.cloudinary.com/demo/stay.jpg"), AIServiceError);
    assert.throws(() => parseCloudinaryImageUrl("https://example.com/stay.jpg"), AIServiceError);
    assert.throws(() => parseCloudinaryImageUrl("https://user:pass@res.cloudinary.com/stay.jpg"), AIServiceError);
    assert.equal(isPublicIPv4("8.8.8.8"), true);
    assert.equal(isPublicIPv4("127.0.0.1"), false);
    assert.equal(isPublicIPv4("169.254.10.2"), false);
    assert.equal(isPublicIPv4("192.168.1.1"), false);
});

test("Cloudinary indexing requests JPEG even when the stored URL uses automatic format", () => {
    const plainUrl = getCloudinaryJpegUrl(
        parseCloudinaryImageUrl("https://res.cloudinary.com/demo/image/upload/v12345/stay.png")
    );
    const automaticUrl = getCloudinaryJpegUrl(
        parseCloudinaryImageUrl(
            "https://res.cloudinary.com/demo/image/upload/c_fill,w_600,f_auto/v12345/stay.png"
        )
    );

    assert.equal(
        plainUrl.pathname,
        "/demo/image/upload/f_jpg/v12345/stay.png"
    );
    assert.equal(
        automaticUrl.pathname,
        "/demo/image/upload/f_jpg/c_fill,w_600/v12345/stay.png"
    );
    assert.match(automaticUrl.pathname, /f_jpg/);
    assert.doesNotMatch(automaticUrl.pathname, /f_auto/);
});

test("Cloudinary fetch rejects private DNS answers before making an HTTPS request", async (t) => {
    t.mock.method(dns, "lookup", async () => [{ address: "10.1.2.3", family: 4 }]);
    const requestMock = t.mock.method(https, "get", () => {
        throw new Error("HTTPS should not receive private-address hosts.");
    });

    await assert.rejects(
        fetchCloudinaryImage("https://res.cloudinary.com/demo/image/upload/stay.jpg"),
        /non-public address/
    );
    assert.equal(requestMock.mock.callCount(), 0);
});

test("pinned Cloudinary DNS lookup supports both Node callback result shapes", async (t) => {
    t.mock.method(dns, "lookup", async () => [{ address: "8.8.8.8", family: 4 }]);
    let lookup;
    let requestOptions;
    const request = new EventEmitter();
    request.setTimeout = () => {};
    request.destroy = () => {};
    const response = new EventEmitter();
    response.statusCode = 200;
    response.headers = { "content-type": "image/jpeg", "content-length": "4" };
    response.on = response.on.bind(response);
    t.mock.method(https, "get", (_url, options, callback) => {
        requestOptions = options;
        assert.equal(
            _url.pathname,
            "/demo/image/upload/f_jpg/v12345/stay.jpg"
        );
        lookup = options.lookup;
        callback(response);
        setImmediate(() => {
            response.emit("data", Buffer.from("data"));
            response.emit("end");
        });
        return request;
    });

    await fetchCloudinaryImage("https://res.cloudinary.com/demo/image/upload/v12345/stay.jpg");
    const standardResult = await new Promise((resolve, reject) => {
        lookup("res.cloudinary.com", {}, (error, address, family) => {
            if (error) {
                reject(error);
            } else {
                resolve({ address, family });
            }
        });
    });
    const allResult = await new Promise((resolve, reject) => {
        lookup("res.cloudinary.com", { all: true }, (error, addresses) => {
            if (error) {
                reject(error);
            } else {
                resolve(addresses);
            }
        });
    });

    assert.deepEqual(standardResult, { address: "8.8.8.8", family: 4 });
    assert.deepEqual(allResult, [{ address: "8.8.8.8", family: 4 }]);
    assert.equal(requestOptions.headers.Accept, "image/jpeg,image/png,image/webp");
});

test("Cloudinary fetch rejects redirects, oversized responses, and timed-out requests", async (t) => {
    t.mock.method(dns, "lookup", async () => [{ address: "8.8.8.8", family: 4 }]);
    const request = new EventEmitter();
    request.setTimeout = (_milliseconds, callback) => {
        setImmediate(callback);
    };
    request.destroy = (error) => {
        if (error) {
            request.emit("error", error);
        }
    };

    const redirectResponse = new EventEmitter();
    redirectResponse.statusCode = 302;
    redirectResponse.headers = { location: "http://127.0.0.1/private" };
    redirectResponse.resume = () => {};
    t.mock.method(https, "get", (_url, _options, callback) => {
        callback(redirectResponse);
        return request;
    });
    await assert.rejects(
        fetchCloudinaryImage("https://res.cloudinary.com/demo/image/upload/redirect.jpg"),
        /did not return the listing image directly/
    );

    t.mock.restoreAll();
    t.mock.method(dns, "lookup", async () => [{ address: "8.8.8.8", family: 4 }]);
    const oversizedRequest = new EventEmitter();
    oversizedRequest.setTimeout = () => {};
    oversizedRequest.destroy = () => {};
    const oversizedResponse = new EventEmitter();
    oversizedResponse.statusCode = 200;
    oversizedResponse.headers = {
        "content-type": "image/jpeg",
        "content-length": String(5 * 1024 * 1024 + 1),
    };
    oversizedResponse.destroy = () => {};
    t.mock.method(https, "get", (_url, _options, callback) => {
        callback(oversizedResponse);
        return oversizedRequest;
    });
    await assert.rejects(
        fetchCloudinaryImage("https://res.cloudinary.com/demo/image/upload/large.jpg"),
        /5 MB or smaller/
    );

    t.mock.restoreAll();
    t.mock.method(dns, "lookup", async () => [{ address: "8.8.8.8", family: 4 }]);
    const unsupportedRequest = new EventEmitter();
    unsupportedRequest.setTimeout = () => {};
    unsupportedRequest.destroy = () => {};
    const unsupportedResponse = new EventEmitter();
    unsupportedResponse.statusCode = 200;
    unsupportedResponse.headers = { "content-type": "text/html" };
    unsupportedResponse.resume = () => {};
    t.mock.method(https, "get", (_url, _options, callback) => {
        callback(unsupportedResponse);
        return unsupportedRequest;
    });
    await assert.rejects(
        fetchCloudinaryImage("https://res.cloudinary.com/demo/image/upload/not-an-image.jpg"),
        /unsupported image type "text\/html"/
    );

    t.mock.restoreAll();
    t.mock.method(dns, "lookup", async () => [{ address: "8.8.8.8", family: 4 }]);
    const timedOutRequest = new EventEmitter();
    timedOutRequest.setTimeout = (_milliseconds, callback) => {
        setImmediate(callback);
    };
    timedOutRequest.destroy = (error) => {
        if (error) {
            timedOutRequest.emit("error", error);
        }
    };
    t.mock.method(https, "get", () => timedOutRequest);
    await assert.rejects(
        fetchCloudinaryImage("https://res.cloudinary.com/demo/image/upload/timeout.jpg"),
        /Could not safely download/
    );
});
