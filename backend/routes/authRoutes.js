const express = require("express");

const bcrypt = require("bcrypt");

const jwt = require("jsonwebtoken");

const { rateLimit } = require("express-rate-limit");

const db = require("../config/db");

const authenticateUser = require(
    "../middleware/authMiddleware"
);

const router = express.Router();


const cookieOptions = {

    httpOnly: true,

    secure: process.env.NODE_ENV === "production",

    sameSite: "strict",

    path: "/api"

};


const authLimiter = rateLimit({

    windowMs: 15 * 60 * 1000,

    limit: 20,

    standardHeaders: true,

    legacyHeaders: false,

    message: {
        message: "Too many attempts. Try again later."
    }

});


// Generate authentication token

function generateToken(user) {

    return jwt.sign(

        {
            id: user.id,
            version: user.session_version
        },

        process.env.JWT_SECRET,

        {
            algorithm: "HS256",
            expiresIn: "7d"
        }

    );

}


// Set authentication cookie

function setAuthCookie(res, user) {

    const token = generateToken(user);

    res.cookie("dayflow_token", token, {

        ...cookieOptions,

        maxAge: 7 * 24 * 60 * 60 * 1000

    });

}


// ---------------- REGISTER ----------------

router.post("/register", authLimiter, async (req, res) => {

    try {

        const { name, email, password } = req.body;

        if (

            typeof name !== "string" ||

            typeof email !== "string" ||

            typeof password !== "string"

        ) {

            return res.status(400).json({
                message: "All fields are required"
            });

        }

        const cleanName = name.trim();

        const cleanEmail = email.trim().toLowerCase();

        if (

            cleanName.length < 2 ||

            cleanName.length > 100

        ) {

            return res.status(400).json({
                message: "Enter a valid name"
            });

        }

        if (

            cleanEmail.length > 254 ||

            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)

        ) {

            return res.status(400).json({
                message: "Enter a valid email address"
            });

        }

        if (

            password.length < 12 ||

            Buffer.byteLength(password, "utf8") > 72

        ) {

            return res.status(400).json({
                message:
                    "Password must contain at least 12 characters and fit within 72 bytes"
            });

        }

        const passwordHash = await bcrypt.hash(
            password,
            12
        );

        const [result] = await db.execute(

            `INSERT INTO users
                (name, email, password_hash)
             VALUES (?, ?, ?)`,

            [
                cleanName,
                cleanEmail,
                passwordHash
            ]

        );

        const user = {

            id: result.insertId,

            name: cleanName,

            email: cleanEmail,

            session_version: 0

        };

        setAuthCookie(res, user);

        res.status(201).json({

            message: "Account created successfully",

            user: {

                id: user.id,

                name: user.name,

                email: user.email

            }

        });

    } catch (error) {

        if (error.code === "ER_DUP_ENTRY") {

            return res.status(409).json({
                message: "Unable to register this email"
            });

        }

        console.error(error.message);

        res.status(500).json({
            message: "Registration failed"
        });

    }

});


// ---------------- LOGIN ----------------

router.post("/login", authLimiter, async (req, res) => {

    try {

        const { email, password } = req.body;

        if (

            typeof email !== "string" ||

            typeof password !== "string" ||

            Buffer.byteLength(password, "utf8") > 72

        ) {

            return res.status(400).json({
                message: "Enter valid login details"
            });

        }

        const [users] = await db.execute(

            `SELECT
                id,
                name,
                email,
                password_hash,
                session_version
             FROM users
             WHERE email = ?`,

            [email.trim().toLowerCase()]

        );

        if (users.length === 0) {

            return res.status(401).json({
                message: "Invalid email or password"
            });

        }

        const user = users[0];

        const validPassword = await bcrypt.compare(

            password,

            user.password_hash

        );

        if (!validPassword) {

            return res.status(401).json({
                message: "Invalid email or password"
            });

        }

        setAuthCookie(res, user);

        res.json({

            message: "Login successful",

            user: {

                id: user.id,

                name: user.name,

                email: user.email

            }

        });

    } catch (error) {

        console.error(error.message);

        res.status(500).json({
            message: "Login failed"
        });

    }

});


// ---------------- CURRENT USER ----------------

router.get("/me", authenticateUser, (req, res) => {

    res.json({

        user: {

            id: req.user.id,

            name: req.user.name,

            email: req.user.email

        }

    });

});


// ---------------- LOGOUT ----------------

router.post("/logout", authenticateUser, async (req, res) => {

    try {

        await db.execute(

            `UPDATE users
             SET session_version = session_version + 1
             WHERE id = ?`,

            [req.user.id]

        );

        res.clearCookie(
            "dayflow_token",
            cookieOptions
        );

        res.json({
            message: "Logged out successfully"
        });

    } catch (error) {

        console.error(error.message);

        res.status(500).json({
            message: "Logout failed"
        });

    }

});
router.get("/me", authenticateUser, (req, res) => {

    res.json({

        user: {

            id: req.user.id,

            name: req.user.name,

            email: req.user.email

        }

    });

});

module.exports = router;


module.exports = router;