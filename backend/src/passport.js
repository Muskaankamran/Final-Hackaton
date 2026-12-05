import "dotenv/config";
import passport from "passport";
import { Strategy as GoogleStrategy } from "passport-google-oauth20";
import bcrypt from "bcryptjs";
import { randomBytes } from "node:crypto";
import userModel from "./models/users.model.js";

export function getFrontendBaseUrl() {
    const configuredUrl = process.env.FRONTEND_URL || process.env.FRONTEND_ORIGIN;
    if (!configuredUrl) {
        return process.env.NODE_ENV === "production" ? null : "http://localhost:5173";
    }

    try {
        return new URL(configuredUrl).origin;
    } catch {
        return null;
    }
}

export const googleOAuthConfigured = Boolean(
    process.env.GOOGLE_CLIENT_ID
    && process.env.GOOGLE_CLIENT_SECRET
    && process.env.GOOGLE_CALLBACK_URL
    && process.env.MONGODB_URI
    && process.env.JWT_SECRET
    && (process.env.GOOGLE_OAUTH_SESSION_SECRET || process.env.JWT_SECRET)
    && getFrontendBaseUrl()
);

function emailPattern(email) {
    const escaped = email.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return new RegExp(`^${escaped}$`, "i");
}

if (googleOAuthConfigured) {
    passport.use("google", new GoogleStrategy(
        {
            clientID: process.env.GOOGLE_CLIENT_ID,
            clientSecret: process.env.GOOGLE_CLIENT_SECRET,
            callbackURL: process.env.GOOGLE_CALLBACK_URL,
            state: true
        },
        async (_accessToken, _refreshToken, profile, done) => {
            try {
                const email = profile.emails?.[0]?.value?.trim().toLowerCase();
                if (!email || profile._json?.email_verified !== true) {
                    return done(null, false);
                }

                const user = await userModel.findOne({ email: emailPattern(email) });
                if (user) {
                    return done(null, user);
                }

                const name = (
                    profile.displayName
                    || [profile.name?.givenName, profile.name?.familyName].filter(Boolean).join(" ")
                    || email.split("@")[0]
                ).trim().slice(0, 80);

                const newUser = await userModel.create({
                    username: email,
                    fullName: name,
                    email,
                    password: await bcrypt.hash(randomBytes(32).toString("hex"), 12),
                    role: "customer"
                });
                return done(null, newUser);
            } catch (error) {
                if (error?.code === 11000) {
                    try {
                        const existingUser = await userModel.findOne({ email: emailPattern(profile.emails?.[0]?.value || "") });
                        if (existingUser) return done(null, existingUser);
                    } catch (lookupError) {
                        return done(lookupError);
                    }
                }
                return done(error);
            }
        }
    ));
}
