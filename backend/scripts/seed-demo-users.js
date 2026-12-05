import "dotenv/config";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import userModel from "../src/models/users.model.js";

const requiredRoles = new Set(["admin", "manager", "employee", "customer"]);

async function seedDemoUsers() {
    if (!process.env.MONGODB_URI) {
        throw new Error("MONGODB_URI must be configured.");
    }
    if (!process.env.DEMO_USERS_JSON) {
        throw new Error("Set DEMO_USERS_JSON to a JSON array containing one demo account per role.");
    }

    const accounts = JSON.parse(process.env.DEMO_USERS_JSON);
    if (!Array.isArray(accounts)) {
        throw new Error("DEMO_USERS_JSON must be a JSON array.");
    }

    const suppliedRoles = new Set(accounts.map((account) => account.role));
    if ([...requiredRoles].some((role) => !suppliedRoles.has(role))) {
        throw new Error("Provide one demo account for each of: admin, manager, employee, customer.");
    }

    await mongoose.connect(process.env.MONGODB_URI);
    for (const account of accounts) {
        const email = typeof account.email === "string" ? account.email.trim().toLowerCase() : "";
        const fullName = typeof account.fullName === "string" ? account.fullName.trim() : "";
        if (
            !requiredRoles.has(account.role)
            || !email
            || !fullName
            || typeof account.password !== "string"
            || account.password.length < 12
            || Buffer.byteLength(account.password, "utf8") > 72
        ) {
            throw new Error("Each demo account needs a supported role, email, fullName, and a password of 12 to 72 UTF-8 bytes.");
        }

        const existing = await userModel.findOne({ email });
        if (existing) {
            console.log(`Skipped existing account for ${email}.`);
            continue;
        }

        await userModel.create({
            username: email,
            fullName,
            email,
            password: await bcrypt.hash(account.password, 12),
            role: account.role
        });
        console.log(`Created ${account.role} demo account for ${email}.`);
    }
}

seedDemoUsers()
    .catch((error) => {
        console.error("Demo account seeding failed:", error.message);
        process.exitCode = 1;
    })
    .finally(async () => {
        if (mongoose.connection.readyState !== 0) {
            await mongoose.disconnect();
        }
    });
