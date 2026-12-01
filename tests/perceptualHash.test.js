const assert = require("node:assert/strict");
const test = require("node:test");
const sharp = require("sharp");
const { hammingDistance, perceptualHash } = require("../utils/perceptualHash");

test("perceptual hashes are stable 64-bit values for decoded images", async () => {
    const svg = Buffer.from(
        '<svg width="64" height="64" xmlns="http://www.w3.org/2000/svg"><rect width="64" height="64" fill="white"/><rect width="32" height="64" fill="black"/></svg>'
    );
    const image = await sharp(svg).png().toBuffer();
    const firstHash = await perceptualHash(image);
    const secondHash = await perceptualHash(image);

    assert.match(firstHash, /^[a-f0-9]{16}$/);
    assert.equal(firstHash, secondHash);
    assert.equal(hammingDistance(firstHash, secondHash), 0);
    assert.throws(() => hammingDistance("invalid", firstHash), /64-bit hexadecimal/);
});
