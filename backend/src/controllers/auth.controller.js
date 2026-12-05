import userModel from "../models/users.model.js";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import nodemailer from "nodemailer";
import { createHash, randomBytes } from "node:crypto";
import { getFrontendBaseUrl } from "../passport.js";

const publicRoles = new Set(["customer", "employee", "manager"]);
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function safeUser(user) {
    return {
        id: user._id,
        username: user.username,
        fullName: user.fullName || user.username,
        email: user.email,
        role: user.role === "user" ? "customer" : user.role,
        createdAt: user.createdAt
    };
}

function issueToken(user) {
    if (!process.env.JWT_SECRET) {
        throw new Error("JWT_SECRET is not configured");
    }
    return jwt.sign(
        { id: user._id.toString(), role: user.role === "user" ? "customer" : user.role },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRES_IN || "7d" }
    );
}

function setAuthCookie(res, token) {
    res.cookie("token", token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
        maxAge: 7 * 24 * 60 * 60 * 1000
    });
}

function googleAuthCallback(req, res) {
    try {
        const frontendUrl = getFrontendBaseUrl();
        if (!frontendUrl) {
            return res.status(503).json({ message: "The frontend URL is not configured for Google sign-in." });
        }
        const token = issueToken(req.user);
        setAuthCookie(res, token);

        const finishRedirect = () => {
            res.clearCookie("google-oauth.sid", {
                httpOnly: true,
                secure: process.env.NODE_ENV === "production",
                sameSite: "lax"
            });
            res.redirect(new URL("/oauth/callback", frontendUrl).toString());
        };

        if (req.session) {
            return req.session.destroy((error) => {
                if (error) console.error("OAuth session cleanup failed:", error.message);
                finishRedirect();
            });
        }
        return finishRedirect();
    } catch (error) {
        console.error("Google authentication callback failed:", error.message);
        const frontendUrl = getFrontendBaseUrl();
        if (!frontendUrl) {
            return res.status(500).json({ message: "Google sign-in could not be completed." });
        }
        const redirectUrl = new URL("/login", frontendUrl);
        redirectUrl.searchParams.set("error", "google_failed");
        return res.redirect(redirectUrl.toString());
    }
}

function isValidPassword(password) {
    return typeof password === "string"
        && password.length >= 8
        && Buffer.byteLength(password, "utf8") <= 72;
}

async function registerUser(req, res) {
    try {
        const { username, fullName, email, password } = req.body;
        const name = typeof fullName === "string"
            ? fullName.trim()
            : typeof username === "string" ? username.trim() : "";
        const accountUsername = typeof username === "string" && !fullName
            ? username.trim()
            : typeof email === "string" ? email.trim().toLowerCase() : "";
        const normalizedEmail = typeof email === "string" ? email.trim().toLowerCase() : "";
        const selectedRole = typeof req.body.role === "string" ? req.body.role.toLowerCase() : "customer";
        const requestedRole = selectedRole === "user" ? "customer" : selectedRole;

        if (name.length < 2 || name.length > 80 || !emailPattern.test(normalizedEmail) || !isValidPassword(password)) {
            return res.status(400).json({ message: "Enter a valid name and email, and use a password of 8 to 72 UTF-8 bytes." });
        }
        if (requestedRole === "admin" || !publicRoles.has(requestedRole)) {
            return res.status(403).json({ message: "That role cannot be selected during public registration." });
        }

        const existingUser = await userModel.findOne({
            $or: [{ username: accountUsername }, { email: normalizedEmail }]
        });
        if (existingUser) {
            return res.status(409).json({ message: "An account with this email already exists." });
        }

        const passwordHash = await bcrypt.hash(password, 12);
        const user = await userModel.create({
            username: accountUsername,
            fullName: name,
            email: normalizedEmail,
            password: passwordHash,
            role: requestedRole
        });
        const token = issueToken(user);
        setAuthCookie(res, token);

        return res.status(201).json({
            message: "Account created successfully.",
            user: safeUser(user),
            token
        });
    } catch (error) {
        if (error?.code === 11000) {
            return res.status(409).json({ message: "An account with this email already exists." });
        }
        console.error("Registration failed:", error.message);
        return res.status(500).json({ message: "Unable to create your account right now." });
    }
}

async function loginUser(req, res) {
    try {
        const identifier = typeof req.body.email === "string"
            ? req.body.email.trim().toLowerCase()
            : typeof req.body.username === "string" ? req.body.username.trim() : "";
        const { password } = req.body;

        if (!identifier || typeof password !== "string") {
            return res.status(400).json({ message: "Email and password are required." });
        }

        const user = await userModel.findOne(
            identifier.includes("@") ? { email: identifier } : { username: identifier }
        );
        if (!user || !(await bcrypt.compare(password, user.password))) {
            return res.status(401).json({ message: "The email or password is incorrect." });
        }

        const token = issueToken(user);
        setAuthCookie(res, token);
        return res.status(200).json({
            message: "Signed in successfully.",
            user: safeUser(user),
            token
        });
    } catch (error) {
        console.error("Login failed:", error.message);
        return res.status(500).json({ message: "Unable to sign in right now." });
    }
}

async function getCurrentUser(req, res) {
    try {
        const user = await userModel.findById(req.user.id);
        if (!user) {
            return res.status(401).json({ message: "This account is no longer available." });
        }
        return res.json({ user: safeUser(user) });
    } catch (error) {
        console.error("Current-user lookup failed:", error.message);
        return res.status(500).json({ message: "Unable to verify your session right now." });
    }
}

function logoutUser(req, res) {
    res.clearCookie("token", {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: process.env.NODE_ENV === "production" ? "none" : "lax"
    });
    return res.status(200).json({ message: "You have been signed out." });
}

async function requestPasswordReset(req, res) {
    const normalizedEmail = typeof req.body.email === "string" ? req.body.email.trim().toLowerCase() : "";
    if (!emailPattern.test(normalizedEmail)) {
        return res.status(400).json({ message: "Enter a valid email address." });
    }

    const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASSWORD, MAIL_FROM } = process.env;
    if (!SMTP_HOST || !SMTP_PORT || !SMTP_USER || !SMTP_PASSWORD || !MAIL_FROM) {
        return res.status(503).json({ message: "Password reset email is not configured on this server yet." });
    }

    try {
        const user = await userModel.findOne({ email: normalizedEmail });
        if (!user) {
            return res.json({ message: "If an account exists for that email, a reset link is on its way." });
        }

        const rawToken = randomBytes(32).toString("hex");
        user.passwordResetTokenHash = createHash("sha256").update(rawToken).digest("hex");
        user.passwordResetExpiresAt = new Date(Date.now() + 30 * 60 * 1000);
        await user.save();

        const frontendOrigin = process.env.FRONTEND_ORIGIN?.split(",")[0]?.trim()
            || (process.env.NODE_ENV === "production" ? "" : "http://localhost:5173");
        if (!frontendOrigin) {
            user.passwordResetTokenHash = undefined;
            user.passwordResetExpiresAt = undefined;
            await user.save();
            return res.status(503).json({ message: "The frontend URL is not configured on this server." });
        }

        const transporter = nodemailer.createTransport({
            host: SMTP_HOST,
            port: Number(SMTP_PORT),
            secure: process.env.SMTP_SECURE === "true",
            auth: { user: SMTP_USER, pass: SMTP_PASSWORD }
        });
        const resetUrl = new URL("/reset-password", frontendOrigin);
        resetUrl.searchParams.set("token", rawToken);
        resetUrl.searchParams.set("email", normalizedEmail);

        await transporter.sendMail({
            from: MAIL_FROM,
            to: normalizedEmail,
            subject: "Reset your password",
            text: `Use this link within 30 minutes to reset your password: ${resetUrl.href}`,
            html: `<p>Use the link below within 30 minutes to reset your password.</p><p><a href="${resetUrl.href}">Reset password</a></p>`
        });
        return res.json({ message: "If an account exists for that email, a reset link is on its way." });
    } catch (error) {
        console.error("Password reset email failed:", error.message);
        return res.status(502).json({ message: "We could not send the reset email. Please try again later." });
    }
}

async function resetPassword(req, res) {
    const { token, email, password } = req.body;
    const normalizedEmail = typeof email === "string" ? email.trim().toLowerCase() : "";
    if (typeof token !== "string" || !emailPattern.test(normalizedEmail) || !isValidPassword(password)) {
        return res.status(400).json({ message: "The reset link or new password is invalid." });
    }

    try {
        const tokenHash = createHash("sha256").update(token).digest("hex");
        const user = await userModel.findOne({
            email: normalizedEmail,
            passwordResetTokenHash: tokenHash,
            passwordResetExpiresAt: { $gt: new Date() }
        });
        if (!user) {
            return res.status(400).json({ message: "This reset link is invalid or has expired." });
        }

        user.password = await bcrypt.hash(password, 12);
        user.passwordResetTokenHash = undefined;
        user.passwordResetExpiresAt = undefined;
        await user.save();
        return res.json({ message: "Your password has been updated. You can now sign in." });
    } catch (error) {
        console.error("Password reset failed:", error.message);
        return res.status(500).json({ message: "Unable to reset your password right now." });
    }
}

export {
    registerUser,
    loginUser,
    getCurrentUser,
    logoutUser,
    requestPasswordReset,
    resetPassword,
    googleAuthCallback
};