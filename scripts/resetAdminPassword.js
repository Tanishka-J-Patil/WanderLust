if (process.env.NODE_ENV !== "production") {
    require("dotenv").config();
}

const readline = require("node:readline");
const mongoose = require("mongoose");
const User = require("../models/user");
const getAtlasDatabaseUrl = require("../utils/atlasDatabaseUrl");

const TARGET_USERNAME = "Jyoti";
const MIN_PASSWORD_LENGTH = 12;
const MAX_PASSWORD_BYTES = 1024;

function readHiddenPassword(prompt) {
    const input = process.stdin;
    const output = process.stdout;
    if (!input.isTTY || typeof input.setRawMode !== "function") {
        return Promise.reject(new Error("Run this command directly in a local interactive terminal."));
    }

    return new Promise((resolve, reject) => {
        let password = "";
        const wasRaw = input.isRaw;
        const finish = (error, value) => {
            input.removeListener("keypress", onKeypress);
            input.setRawMode(wasRaw);
            output.write("\n");
            if (error) {
                reject(error);
            } else {
                resolve(value);
            }
        };
        const onKeypress = (character, key = {}) => {
            if (key.ctrl && key.name === "c") {
                const error = new Error("Password reset cancelled.");
                error.code = "PASSWORD_RESET_CANCELLED";
                finish(error);
                return;
            }
            if (key.name === "return" || key.name === "enter") {
                finish(null, password);
                return;
            }
            if (key.name === "backspace") {
                password = Array.from(password).slice(0, -1).join("");
                return;
            }
            if (character && !key.ctrl && !key.meta) {
                password += character;
            }
        };

        readline.emitKeypressEvents(input);
        input.setRawMode(true);
        input.setEncoding("utf8");
        input.on("keypress", onKeypress);
        input.resume();
        output.write(prompt);
    });
}

async function main() {
    if (process.argv.length !== 2) {
        throw new Error("Do not pass a username or password as a command-line argument.");
    }

    let password;
    let confirmation;
    try {
        password = await readHiddenPassword("New password (input hidden): ");
        if (Array.from(password).length < MIN_PASSWORD_LENGTH ||
            Buffer.byteLength(password, "utf8") > MAX_PASSWORD_BYTES) {
            throw new Error("Password must be at least 12 characters and no more than 1024 UTF-8 bytes.");
        }
        confirmation = await readHiddenPassword("Confirm new password (input hidden): ");
        if (password !== confirmation) {
            throw new Error("The password entries do not match.");
        }

        await mongoose.connect(getAtlasDatabaseUrl());
        const user = await User.findOne({ username: TARGET_USERNAME });
        if (!user) {
            throw new Error("The specified account was not found.");
        }
        if (user.role !== "admin") {
            throw new Error("The specified account is not an administrator; no changes were made.");
        }

        const originalRole = user.role;
        await user.setPassword(password);
        await user.save();

        const result = await User.authenticate()(TARGET_USERNAME, password);
        if (!result.user || result.user.role !== originalRole) {
            throw new Error("Password verification failed or the administrator role changed.");
        }

        console.log("Password reset and verified for the existing Jyoti admin account. The role remains admin.");
    } finally {
        password = "";
        confirmation = "";
        if (mongoose.connection.readyState !== 0) {
            await mongoose.disconnect();
        }
    }
}

main().catch((error) => {
    if (error.code === "PASSWORD_RESET_CANCELLED") {
        console.error("Password reset cancelled; no password change was confirmed.");
    } else if (error.message === "Run this command directly in a local interactive terminal.") {
        console.error(error.message);
    } else if (
        error.message === "Do not pass a username or password as a command-line argument." ||
        error.message.startsWith("Password must be") ||
        error.message === "The password entries do not match." ||
        error.message === "The specified account was not found." ||
        error.message === "The specified account is not an administrator; no changes were made." ||
        error.message === "Password verification failed or the administrator role changed."
    ) {
        console.error(error.message);
    } else {
        console.error("Password reset failed. Check Atlas connectivity and configuration, then retry.");
    }
    process.exitCode = 1;
});
