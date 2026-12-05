import express from "express";
import {
    getCurrentUser,
    googleAuthCallback,
    loginUser,
    logoutUser,
    registerUser,
    requestPasswordReset,
    resetPassword
} from "../controllers/auth.controller.js";
import { authenticateToken } from "../middlewares/auth.middleware.js";
import passport from "passport";
import { getFrontendBaseUrl, googleOAuthConfigured } from "../passport.js";
const router = express.Router();

function googleErrorRedirect() {
    const frontendUrl = getFrontendBaseUrl();
    if (!frontendUrl) return "/";
    const url = new URL("/login", frontendUrl);
    url.searchParams.set("error", "google_failed");
    return url.toString();
}

router.get("/google", (req, res, next) => {
    if (!googleOAuthConfigured) {
        const frontendUrl = getFrontendBaseUrl();
        if (!frontendUrl) {
            return res.status(503).json({ message: "Google sign-in is not configured on this server." });
        }
        const url = new URL("/login", frontendUrl);
        url.searchParams.set("error", "google_unavailable");
        return res.redirect(url.toString());
    }
    return passport.authenticate("google", {
        scope: ["profile", "email"],
        session: false
    })(req, res, next);
});
router.get(
    "/google/callback",
    passport.authenticate("google", {
        failureRedirect: googleErrorRedirect(),
        session: false
    }),
    googleAuthCallback
);
router.post("/register", registerUser);
router.post("/login", loginUser);
router.post("/logout", logoutUser);
router.get("/me", authenticateToken, getCurrentUser);
router.post("/forgot-password", requestPasswordReset);
router.post("/reset-password", resetPassword);

export default router;