module.exports = function getAtlasDatabaseUrl() {
    const connectionString = process.env.ATLASDB_URL;
    if (typeof connectionString !== "string" || connectionString.trim() === "") {
        throw new Error("ATLASDB_URL is required. Set it in .env for local development or in the deployment environment.");
    }

    let atlasUrl;
    try {
        atlasUrl = new URL(connectionString.trim());
    } catch {
        throw new Error("ATLASDB_URL must be a valid MongoDB Atlas connection string.");
    }

    const isMongoProtocol = atlasUrl.protocol === "mongodb:" || atlasUrl.protocol === "mongodb+srv:";
    const isAtlasHost = atlasUrl.hostname.toLowerCase().endsWith(".mongodb.net");
    if (!isMongoProtocol || !isAtlasHost) {
        throw new Error("ATLASDB_URL must point to MongoDB Atlas; local MongoDB connections are not supported.");
    }

    return connectionString.trim();
};
