const sharp = require("sharp");

const HASH_SIZE = 8;
const SAMPLE_SIZE = 32;
const COSINES = Array.from({ length: SAMPLE_SIZE }, (_, position) =>
    Array.from({ length: HASH_SIZE }, (_, frequency) =>
        Math.cos(((2 * position + 1) * frequency * Math.PI) / (2 * SAMPLE_SIZE))
    )
);

async function perceptualHash(imageBuffer) {
    const { data } = await sharp(imageBuffer, { limitInputPixels: 40_000_000 })
        .rotate()
        .resize(SAMPLE_SIZE, SAMPLE_SIZE, { fit: "fill" })
        .greyscale()
        .removeAlpha()
        .raw()
        .toBuffer({ resolveWithObject: true });

    const coefficients = [];
    for (let vertical = 0; vertical < HASH_SIZE; vertical += 1) {
        for (let horizontal = 0; horizontal < HASH_SIZE; horizontal += 1) {
            let coefficient = 0;
            for (let y = 0; y < SAMPLE_SIZE; y += 1) {
                for (let x = 0; x < SAMPLE_SIZE; x += 1) {
                    coefficient += data[y * SAMPLE_SIZE + x] *
                        COSINES[x][horizontal] *
                        COSINES[y][vertical];
                }
            }
            coefficients.push(coefficient);
        }
    }

    const acCoefficients = coefficients.slice(1).sort((left, right) => left - right);
    const median = acCoefficients[Math.floor(acCoefficients.length / 2)];
    let hash = 0n;
    for (let index = 0; index < coefficients.length; index += 1) {
        hash = (hash << 1n) | (coefficients[index] > median ? 1n : 0n);
    }
    return hash.toString(16).padStart(16, "0");
}

function hammingDistance(left, right) {
    if (!/^[a-f0-9]{16}$/i.test(left) || !/^[a-f0-9]{16}$/i.test(right)) {
        throw new TypeError("Perceptual hashes must be 64-bit hexadecimal strings.");
    }
    let difference = BigInt(`0x${left}`) ^ BigInt(`0x${right}`);
    let distance = 0;
    while (difference) {
        distance += Number(difference & 1n);
        difference >>= 1n;
    }
    return distance;
}

module.exports = {
    hammingDistance,
    perceptualHash,
};
