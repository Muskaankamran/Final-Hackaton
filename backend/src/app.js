import "dotenv/config";
import express  from "express";
import authRoutes from "./routes/auth.routes.js";
import cookieParser from "cookie-parser";
import cors from "cors";
import session from "express-session";
import MongoStore from "connect-mongo";
import passport from "passport";
import { googleOAuthConfigured } from "./passport.js";
const app = express();

const configuredOrigins = [
    ...(process.env.FRONTEND_ORIGIN || "").split(","),
    ...(process.env.FRONTEND_URL || "").split(",")
]
    .map((origin) => origin.trim())
    .filter(Boolean);
if (process.env.NODE_ENV !== "production") {
    configuredOrigins.push("http://localhost:5173", "http://localhost:4173");
}

if (process.env.NODE_ENV === "production") {
    app.set("trust proxy", 1);
}

app.use(cors({
    origin(origin, callback) {
        callback(null, !origin || configuredOrigins.includes(origin));
    },
    credentials: true
}));
app.use(express.json());
app.use(cookieParser());
if (googleOAuthConfigured) {
    app.use(session({
        name: "google-oauth.sid",
        secret: process.env.GOOGLE_OAUTH_SESSION_SECRET || process.env.JWT_SECRET,
        store: MongoStore.create({
            mongoUrl: process.env.MONGODB_URI,
            collectionName: "oauth_sessions",
            ttl: 10 * 60
        }),
        resave: false,
        saveUninitialized: false,
        cookie: {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
            maxAge: 10 * 60 * 1000
        }
    }));
}
app.use(passport.initialize());

app.use("/api/auth", authRoutes)

export default app;