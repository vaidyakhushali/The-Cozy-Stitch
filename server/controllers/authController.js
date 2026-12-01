
const { db } = require("../config/db");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

// REGISTER NEW USER
exports.register = async (req, res) => {
    try {
        const { name, email, password } = req.body || {};

        // VALIDATION
        if (!name || !email || !password) {
            return res.status(400).json({
                message: "Please fill in all fields."
            });
        }

        const cleanName = name.trim();
        const cleanEmail = email.trim().toLowerCase();

        if (!cleanName || cleanName.length > 100) {
            return res.status(400).json({
                message: "Please enter a valid name (maximum 100 characters)."
            });
        }

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!emailRegex.test(cleanEmail)) {
            return res.status(400).json({
                message: "Please enter a valid email address."
            });
        }

        if (typeof password !== "string" || password.length < 6) {
            return res.status(400).json({
                message: "Password must contain at least 6 characters."
            });
        }

        if (Buffer.byteLength(password, "utf8") > 72) {
            return res.status(400).json({
                message: "Password is too long."
            });
        }

        // CHECK EXISTING USER
        const [existingUsers] = await db.query(
            "SELECT id FROM users WHERE email = ? LIMIT 1",
            [cleanEmail]
        );

        if (existingUsers.length > 0) {
            return res.status(409).json({
                message: "Email is already registered."
            });
        }

        // HASH PASSWORD
        const hashedPassword = await bcrypt.hash(password, 12);

        // CREATE USER
        const [result] = await db.query(
            `INSERT INTO users (name, email, password)
             VALUES (?, ?, ?)`,
            [cleanName, cleanEmail, hashedPassword]
        );

        return res.status(201).json({
            message: "Registration successful.",
            userId: result.insertId
        });

    } catch (error) {
        console.error("Registration Error:", error.message);

        if (error.code === "ER_DUP_ENTRY") {
            return res.status(409).json({
                message: "Email is already registered."
            });
        }

        return res.status(500).json({
            message: "Registration failed. Please try again later."
        });
    }
};


// LOGIN USER
exports.login = async (req, res) => {
    try {
        const { email, password } = req.body || {};

        // VALIDATION
        if (!email || !password) {
            return res.status(400).json({
                message: "Email and password are required."
            });
        }

        if (typeof email !== "string" || typeof password !== "string") {
            return res.status(400).json({
                message: "Invalid login details."
            });
        }

        const cleanEmail = email.trim().toLowerCase(); 

        if (!cleanEmail) {
            return res.status(400).json({
                message: "Please enter your email address."
            });
        }

        // CHECK JWT CONFIGURATION
        if (!process.env.JWT_SECRET) {
            console.error("JWT_SECRET is missing from environment variables.");

            return res.status(500).json({
                message: "Login service is temporarily unavailable."
            });
        }

        // FIND USER
        const [users] = await db.query(
            `SELECT id, name, email, password, role
             FROM users
             WHERE email = ?
             LIMIT 1`,
            [cleanEmail]
        );

        if (users.length === 0) {
            return res.status(401).json({
                message: "Invalid email or password."
            });
        }

        const user = users[0];

        // VERIFY PASSWORD
        const isMatch = await bcrypt.compare(password, user.password);

        if (!isMatch) {
            return res.status(401).json({
                message: "Invalid email or password."
            });
        }

        // GENERATE JWT TOKEN
        const userRole = user.role || "customer";

        const token = jwt.sign(
            {
                id: user.id,
                role: userRole
            },
            process.env.JWT_SECRET,
            {
                expiresIn: "1d"
            }
        );

        // SEND RESPONSE
        return res.status(200).json({
            message: "Login successful.",
            token,
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                role: userRole
            }
        });

    } catch (error) {
        console.error("Login Error:", error.message);

        return res.status(500).json({
            message: "Login failed. Please try again later."
        });
    }
};
