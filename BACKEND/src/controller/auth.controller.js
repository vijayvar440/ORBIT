
const userModel = require("../model/user.model");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");

// Generate JWT
function generateToken(user) {
    if (!process.env.JWT_SECRET) {
        throw new Error("JWT_SECRET is missing in environment variables");
    }

    return jwt.sign(
        {
            id: user._id,
            role: user.role
        },
        process.env.JWT_SECRET,
        {
            expiresIn: "7d"
        }
    );
}

// Cookie options
function getCookieOptions() {
    const isProduction = process.env.NODE_ENV === "production";

    return {
        httpOnly: true,
        secure: isProduction,
        sameSite: isProduction ? "none" : "lax",
        maxAge: 7 * 24 * 60 * 60 * 1000,
        path: "/"
    };
}

// REGISTER USER
async function registerUser(req, res) {
    try {
        if (!process.env.JWT_SECRET) {
            throw new Error("JWT_SECRET is missing");
        }

        let { username, email, password } = req.body || {};

        // Required fields
        if (
            typeof username !== "string" ||
            typeof email !== "string" ||
            typeof password !== "string"
        ) {
            return res.status(400).json({
                message: "Username, email and password are required."
            });
        }

        username = username.trim();
        email = email.trim().toLowerCase();

        // Username validation
        if (
            username.length < 3 ||
            username.length > 30 ||
            !/^[a-zA-Z0-9_]+$/.test(username)
        ) {
            return res.status(400).json({
                message: "Username must be 3-30 characters and contain only letters, numbers and underscores."
            });
        }

        // Email validation
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!emailRegex.test(email)) {
            return res.status(400).json({
                message: "Please enter a valid email address."
            });
        }

        // Password validation
        if (password.length < 8 || password.length > 72) {
            return res.status(400).json({
                message: "Password must be between 8 and 72 characters."
            });
        }

        // Check existing user
        const existingUser = await userModel.findOne({
            $or: [
                { email: email },
                { username: username }
            ]
        });

        if (existingUser) {
            return res.status(409).json({
                message: "Username or email already exists."
            });
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 10);

        // Create user
        const user = await userModel.create({
            username,
            email,
            password: hashedPassword,
            role: "user"
        });

        // Generate token
        const token = generateToken(user);

        // Set cookie
        res.cookie("token", token, getCookieOptions());

        return res.status(201).json({
            message: "User registered successfully.",
            token,
            user: {
                id: user._id,
                username: user.username,
                email: user.email,
                role: user.role
            }
        });

    } catch (err) {
        console.error("REGISTER ERROR:", err);

        if (err.code === 11000) {
            return res.status(409).json({
                message: "Username or email already exists."
            });
        }

        return res.status(500).json({
            message: "Registration failed. Please try again."
        });
    }
}

// LOGIN USER
async function logingUser(req, res) {
    try {
        const { email, password } = req.body || {};

        if (
            typeof email !== "string" ||
            typeof password !== "string" ||
            !email.trim() ||
            !password
        ) {
            return res.status(400).json({
                message: "Email and password are required."
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        const user = await userModel.findOne({
            email: normalizedEmail
        });

        if (!user) {
            return res.status(401).json({
                message: "Invalid email or password."
            });
        }

        const isMatch = await bcrypt.compare(
            password,
            user.password
        );

        if (!isMatch) {
            return res.status(401).json({
                message: "Invalid email or password."
            });
        }

        const token = generateToken(user);

        res.cookie("token", token, getCookieOptions());

        return res.status(200).json({
            message: "User login successful.",
            token,
            user: {
                id: user._id,
                username: user.username,
                email: user.email,
                role: user.role
            }
        });

    } catch (err) {
        console.error("LOGIN ERROR:", err);

        return res.status(500).json({
            message: "Login failed. Please try again."
        });
    }
}

// LOGOUT USER
async function logOutUser(req, res) {
    try {
        res.clearCookie("token", getCookieOptions());

        return res.status(200).json({
            message: "User logout successful."
        });

    } catch (err) {
        console.error("LOGOUT ERROR:", err);

        return res.status(500).json({
            message: "Logout failed."
        });
    }
}

module.exports = {
    registerUser,
    logingUser,
    logOutUser
};
