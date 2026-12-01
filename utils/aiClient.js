const dns = require("node:dns").promises;
const https = require("node:https");
const net = require("node:net");

const CLOUDFLARE_API_BASE = "https://api.cloudflare.com/client/v4";
const CLOUDFLARE_IMAGE_HOST = "res.cloudinary.com";
const EMBEDDING_MODEL_ID = "@cf/google/embeddinggemma-2";
const EMBEDDING_DIMENSIONS = 768;
const EMBEDDING_MODEL_VERSION = `${EMBEDDING_MODEL_ID}:${EMBEDDING_DIMENSIONS}:search-result-v1`;
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const BLOCKED_IPV4_RANGES = [
    ["0.0.0.0", 8],
    ["10.0.0.0", 8],
    ["100.64.0.0", 10],
    ["127.0.0.0", 8],
    ["169.254.0.0", 16],
    ["172.16.0.0", 12],
    ["192.0.0.0", 24],
    ["192.0.2.0", 24],
    ["192.88.99.0", 24],
    ["192.168.0.0", 16],
    ["198.18.0.0", 15],
    ["198.51.100.0", 24],
    ["203.0.113.0", 24],
    ["224.0.0.0", 4],
    ["240.0.0.0", 4],
];

class AIServiceError extends Error {
    constructor(message) {
        super(message);
        this.name = "AIServiceError";
    }
}

function getCloudflareCredentials() {
    const accountId = process.env.CLOUDFLARE_ACCOUNT_ID?.trim();
    const apiToken = process.env.CLOUDFLARE_API_TOKEN?.trim();

    if (!accountId || !/^[a-f0-9]{32}$/i.test(accountId)) {
        throw new AIServiceError("Cloudflare Workers AI account credentials are not configured.");
    }
    if (!apiToken) {
        throw new AIServiceError("Cloudflare Workers AI account credentials are not configured.");
    }

    return { accountId, apiToken };
}

function assertCloudflareConfigured() {
    getCloudflareCredentials();
}

function normalizeImageType(mimeType) {
    const normalized = String(mimeType || "").split(";", 1)[0].trim().toLowerCase();
    if (!ALLOWED_IMAGE_TYPES.has(normalized)) {
        throw new AIServiceError("Use a JPEG, PNG, or WebP image for AI search.");
    }
    return normalized;
}

function makeImageDataUri(buffer, mimeType) {
    if (!Buffer.isBuffer(buffer) || buffer.length === 0 || buffer.length > MAX_IMAGE_BYTES) {
        throw new AIServiceError("AI images must be between 1 byte and 5 MB.");
    }
    return `data:${normalizeImageType(mimeType)};base64,${buffer.toString("base64")}`;
}

function parseCloudinaryImageUrl(value) {
    let url;
    try {
        url = new URL(value);
    } catch {
        throw new AIServiceError("Listing image URL is invalid.");
    }

    if (
        url.protocol !== "https:" ||
        url.hostname.toLowerCase() !== CLOUDFLARE_IMAGE_HOST ||
        (url.port && url.port !== "443") ||
        url.username ||
        url.password
    ) {
        throw new AIServiceError("Listing images must use an HTTPS Cloudinary URL.");
    }

    return url;
}

function getCloudinaryJpegUrl(url) {
    const segments = url.pathname.split("/");
    const uploadIndex = segments.indexOf("upload");
    if (uploadIndex < 0) {
        throw new AIServiceError("Listing image URL is not a Cloudinary upload URL.");
    }

    segments.splice(uploadIndex + 1, 0, "f_jpg");
    for (let index = uploadIndex + 2; index < segments.length; index += 1) {
        if (/^v\d+$/.test(segments[index])) {
            break;
        }
        segments[index] = segments[index]
            .split(",")
            .filter((transformation) => transformation !== "f_auto")
            .join(",");
    }

    url.pathname = segments.filter((segment) => segment !== "").join("/");
    return url;
}

function ipv4ToNumber(address) {
    if (net.isIP(address) !== 4) {
        return null;
    }
    return address.split(".").reduce((value, octet) => (value * 256) + Number(octet), 0) >>> 0;
}

function isPublicIPv4(address) {
    const value = ipv4ToNumber(address);
    if (value === null) {
        return false;
    }

    return !BLOCKED_IPV4_RANGES.some(([base, prefix]) => {
        const baseValue = ipv4ToNumber(base);
        const mask = prefix === 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0;
        return (value & mask) === (baseValue & mask);
    });
}

function withTimeout(promise, timeoutMs, message) {
    let timer;
    const timeout = new Promise((_, reject) => {
        timer = setTimeout(() => reject(new AIServiceError(message)), timeoutMs);
    });
    return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

async function resolvePublicCloudinaryAddress(hostname) {
    let records;
    try {
        records = await withTimeout(
            dns.lookup(hostname, { all: true, family: 4, verbatim: true }),
            5000,
            "Cloudinary image host lookup timed out."
        );
    } catch (error) {
        if (error instanceof AIServiceError) {
            throw error;
        }
        throw new AIServiceError("Could not safely resolve the Cloudinary image host.");
    }

    if (!records.length || records.some((record) => !isPublicIPv4(record.address))) {
        throw new AIServiceError("Cloudinary image host resolved to a non-public address.");
    }
    return records[0].address;
}

async function fetchCloudinaryImage(value) {
    const url = getCloudinaryJpegUrl(parseCloudinaryImageUrl(value));
    const address = await resolvePublicCloudinaryAddress(url.hostname);

    return new Promise((resolve, reject) => {
        let settled = false;
        let totalTimeout;
        let receivedBytes = 0;
        const chunks = [];
        const finish = (error, image) => {
            if (settled) {
                return;
            }
            settled = true;
            clearTimeout(totalTimeout);
            if (error) {
                reject(error);
            } else {
                resolve(image);
            }
        };

        const request = https.get(
            url,
            {
                lookup: (_hostname, options, callback) => {
                    if (options?.all) {
                        callback(null, [{ address, family: 4 }]);
                        return;
                    }
                    callback(null, address, 4);
                },
                headers: { Accept: "image/jpeg,image/png,image/webp" },
            },
            (response) => {
                if (response.statusCode !== 200) {
                    response.resume();
                    finish(new AIServiceError("Cloudinary did not return the listing image directly."));
                    return;
                }

                let contentType = String(response.headers["content-type"] || "")
                    .split(";", 1)[0]
                    .trim()
                    .toLowerCase();
                if (contentType === "image/jpg" || contentType === "image/pjpeg") {
                    contentType = "image/jpeg";
                }
                if (!ALLOWED_IMAGE_TYPES.has(contentType)) {
                    response.resume();
                    finish(new AIServiceError(
                        `Cloudinary returned unsupported image type "${contentType || "missing"}".`
                    ));
                    return;
                }

                const declaredLength = Number(response.headers["content-length"]);
                if (Number.isFinite(declaredLength) && declaredLength > MAX_IMAGE_BYTES) {
                    response.destroy();
                    finish(new AIServiceError("Cloudinary listing images must be 5 MB or smaller."));
                    return;
                }

                response.on("data", (chunk) => {
                    receivedBytes += chunk.length;
                    if (receivedBytes > MAX_IMAGE_BYTES) {
                        response.destroy();
                        request.destroy();
                        finish(new AIServiceError("Cloudinary listing images must be 5 MB or smaller."));
                        return;
                    }
                    chunks.push(chunk);
                });
                response.on("end", () => {
                    if (!receivedBytes) {
                        finish(new AIServiceError("Cloudinary returned an empty listing image."));
                        return;
                    }
                    finish(null, { buffer: Buffer.concat(chunks), mimeType: contentType });
                });
                response.on("error", () => {
                    finish(new AIServiceError("Could not safely download the Cloudinary listing image."));
                });
            }
        );

        request.on("error", (error) => {
            const reason = error.code || "network error";
            finish(new AIServiceError(`Could not safely download the Cloudinary listing image (${reason}).`));
        });
        if (!settled) {
            totalTimeout = setTimeout(
                () => request.destroy(new Error("Cloudinary image download timed out.")),
                15_000
            );
            request.setTimeout(10_000, () => request.destroy(new Error("Cloudinary request timed out.")));
        }
    });
}

function buildQueryText(text) {
    const query = String(text || "").trim();
    if (!query) {
        throw new AIServiceError("AI search text cannot be empty.");
    }
    return `task: search result | query: ${query}`;
}

function buildListingText(listing) {
    const title = String(listing.title || "").trim() || "none";
    const details = [
        listing.description,
        listing.location && `Location: ${listing.location}`,
        listing.country && `Country: ${listing.country}`,
        listing.category && `Category: ${listing.category}`,
        listing.price !== undefined && listing.price !== null && `Price: ${listing.price}`,
    ].filter(Boolean).join("\n");
    return `task: search result | title: ${title} | text: ${details || title}`;
}

function requireEmbedding(value, name) {
    if (
        !Array.isArray(value) ||
        value.length !== EMBEDDING_DIMENSIONS ||
        !value.every((number) => typeof number === "number" && Number.isFinite(number))
    ) {
        throw new AIServiceError(
            `Cloudflare returned an invalid ${name} embedding; expected ${EMBEDDING_DIMENSIONS} finite numbers.`
        );
    }
    return value;
}

function getCloudflareErrorMessage(responseBody, status) {
    const details = Array.isArray(responseBody?.errors)
        ? responseBody.errors.map((error) => error?.message).filter(Boolean).join(" ")
        : "";
    const reason = details || "The provider is unavailable or its free quota is exhausted.";
    return `Cloudflare Workers AI returned ${status}: ${reason.slice(0, 300)}`;
}

async function requestEmbeddings(payload, expectedCount) {
    const { accountId, apiToken } = getCloudflareCredentials();
    let response;
    try {
        response = await fetch(
            `${CLOUDFLARE_API_BASE}/accounts/${accountId}/ai/run/${EMBEDDING_MODEL_ID}`,
            {
                method: "POST",
                headers: {
                    Authorization: `Bearer ${apiToken}`,
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({ ...payload, dimensions: EMBEDDING_DIMENSIONS }),
                signal: AbortSignal.timeout(30_000),
            }
        );
    } catch {
        throw new AIServiceError("Cloudflare Workers AI is unavailable.");
    }

    let responseBody;
    try {
        responseBody = await response.json();
    } catch {
        throw new AIServiceError("Cloudflare Workers AI returned an invalid response.");
    }

    if (!response.ok || responseBody?.success !== true) {
        throw new AIServiceError(getCloudflareErrorMessage(responseBody, response.status));
    }

    const result = responseBody.result;
    if (!result || typeof result !== "object" || result.model !== EMBEDDING_MODEL_ID) {
        throw new AIServiceError("Cloudflare Workers AI returned an unexpected model identity.");
    }
    if (!Array.isArray(result.data) || result.data.length !== expectedCount) {
        throw new AIServiceError("Cloudflare Workers AI returned an unexpected number of embeddings.");
    }

    return result.data.map((entry, index) => {
        if (entry?.index !== undefined && entry.index !== index) {
            throw new AIServiceError("Cloudflare Workers AI returned embeddings in an unexpected order.");
        }
        return requireEmbedding(entry?.embedding, "multimodal");
    });
}

async function requestImageEmbedding(image) {
    const dataUri = makeImageDataUri(image.buffer, image.mimeType);
    const [embedding] = await requestEmbeddings({
        messages: [[{
            role: "user",
            content: [{ type: "image_url", image_url: { url: dataUri } }],
        }]],
    }, 1);
    return embedding;
}

async function encodeText(text) {
    const [embedding] = await encodeTexts([text]);
    return embedding;
}

async function encodeTexts(texts) {
    if (!Array.isArray(texts) || texts.length === 0) {
        throw new AIServiceError("AI search text cannot be empty.");
    }
    const input = texts.map(buildQueryText);
    return requestEmbeddings({ input }, input.length);
}

async function encodeListingText(listing) {
    const [embedding] = await requestEmbeddings({ input: [buildListingText(listing)] }, 1);
    return embedding;
}

async function encodeImage(file) {
    return requestImageEmbedding({
        buffer: file?.buffer,
        mimeType: file?.mimetype,
    });
}

async function encodeListing(listing) {
    const imageUrls = [
        listing.image?.url,
        ...(listing.images || []).map((image) => image?.url),
    ].filter(Boolean);
    imageUrls.forEach(parseCloudinaryImageUrl);

    const imageEmbeddings = [];
    for (const imageUrl of imageUrls) {
        const image = await fetchCloudinaryImage(imageUrl);
        imageEmbeddings.push(await requestImageEmbedding(image));
    }
    const textEmbedding = await encodeListingText(listing);

    return {
        textEmbedding,
        imageEmbedding: listing.image?.url ? imageEmbeddings.shift() : null,
        galleryEmbeddings: imageEmbeddings,
        embeddingModelVersion: EMBEDDING_MODEL_VERSION,
    };
}

module.exports = {
    AIServiceError,
    EMBEDDING_DIMENSIONS,
    EMBEDDING_MODEL_ID,
    EMBEDDING_MODEL_VERSION,
    assertCloudflareConfigured,
    buildListingText,
    buildQueryText,
    encodeImage,
    encodeListing,
    encodeListingText,
    encodeText,
    encodeTexts,
    fetchCloudinaryImage,
    getCloudinaryJpegUrl,
    isPublicIPv4,
    parseCloudinaryImageUrl,
    requireEmbedding,
};
