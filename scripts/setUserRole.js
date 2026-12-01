if (process.env.NODE_ENV !== "production") {
    require("dotenv").config();
}

const mongoose = require("mongoose");
const User = require("../models/user");
const getAtlasDatabaseUrl = require("../utils/atlasDatabaseUrl");

async function main() {
    const [username, role] = process.argv.slice(2);
    if (!username || !["admin", "user"].includes(role)) {
        throw new Error("Usage: npm run user:role -- <username> <admin|user>");
    }

    await mongoose.connect(getAtlasDatabaseUrl());
    try {
        const user = await User.findOneAndUpdate(
            { username },
            { $set: { role } },
            { new: true, runValidators: true }
        ).select("username role");
        if (!user) {
            throw new Error(`No account found for username "${username}".`);
        }
        console.log(`Set role "${role}" for ${user.username}.`);
    } finally {
        await mongoose.disconnect();
    }
}

main().catch((error) => {
    console.error("Could not update user role:", error.message);
    process.exitCode = 1;
});
