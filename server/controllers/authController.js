const { db } = require("../config/db");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const sendEmail = require("../utils/emailService");

//* LOGIN SECURITY SETTINGS
const MAX_LOGIN_ATTEMPTS = 3;
const LOCK_DURATION_MINUTES = 5;

//* REGISTER NEW USER

// REGISTER NEW USER
exports.register = async (req, res) => {
  try {
    const { name, email, password } = req.body || {};

    if (!name || !email || !password) {
      return res.status(400).json({
        message: "Please fill in all fields.",
      });
    }

    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();

    if (!cleanName || cleanName.length > 100) {
      return res.status(400).json({
        message: "Please enter a valid name (maximum 100 characters).",
      });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(cleanEmail)) {
      return res.status(400).json({
        message: "Please enter a valid email address.",
      });
    }

    if (typeof password !== "string" || password.length < 6) {
      return res.status(400).json({
        message: "Password must contain at least 6 characters.",
      });
    }

    if (Buffer.byteLength(password, "utf8") > 72) {
      return res.status(400).json({
        message: "Password is too long.",
      });
    }

    const [existingUsers] = await db.query(
      "SELECT id FROM users WHERE email = ? LIMIT 1",
      [cleanEmail],
    );

    if (existingUsers.length > 0) {
      return res.status(409).json({
        message: "Email is already registered.",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const [result] = await db.query(
      `INSERT INTO users (name, email, password)
       VALUES (?, ?, ?)`,
      [cleanName, cleanEmail, hashedPassword],
    );

    // SEND WELCOME EMAIL AFTER SUCCESSFUL REGISTRATION
    try {
      const frontendUrl = (
        process.env.FRONTEND_URL || "http://localhost:5173"
      ).replace(/\/+$/, "");

      // Escape user name before inserting it into HTML
      const safeName = cleanName.replace(/[&<>"']/g, (char) => {
        const entities = {
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        };

        return entities[char];
      });

      await sendEmail({
        to: cleanEmail,
        subject: "Welcome to The Cozy Stitch! 💗",
        textContent: `Hello ${cleanName},

Welcome to The Cozy Stitch!

We're so happy to have you here.

Discover thoughtfully handmade crochet creations, made with love and care.

Explore our collection:
${frontendUrl}

Thank you for joining our little handmade community.

With love,
The Cozy Stitch Team`,

        htmlContent: `
          <div style="
            font-family: Arial, sans-serif;
            max-width: 600px;
            margin: 30px auto;
            padding: 35px 25px;
            background: #fffafa;
            color: #2b2024;
            border: 1px solid #f0dce0;
            border-radius: 12px;
            text-align: center;
          ">

            <h1 style="
              color: #a66b70;
              font-size: 26px;
              letter-spacing: 2px;
              margin-bottom: 25px;
            ">
              THE COZY STITCH
            </h1>

            <div style="
              width: 55px;
              height: 2px;
              background: #d99aa2;
              margin: 0 auto 25px;
            "></div>

            <h2 style="
              color: #a66b70;
              font-size: 25px;
            ">
              Welcome to our little world! 💗
            </h2>

            <p style="font-size: 16px; line-height: 1.8;">
              Hello <strong>${safeName}</strong>,
            </p>

            <p style="font-size: 15px; line-height: 1.8; color: #66565b;">
              We're so happy to have you as part of
              <strong>The Cozy Stitch</strong> family!
            </p>

            <p style="font-size: 15px; line-height: 1.8; color: #66565b;">
              Discover thoughtfully handmade crochet creations,
              each made with love, care and a little extra warmth.
            </p>

            <a href="${frontendUrl}"
               style="
                 display: inline-block;
                 margin: 25px 0;
                 padding: 14px 32px;
                 background: #a66b70;
                 color: #ffffff;
                 text-decoration: none;
                 border-radius: 6px;
                 font-size: 14px;
                 letter-spacing: 1px;
                 font-weight: bold;
               ">
              EXPLORE OUR COLLECTION
            </a>

            <p style="
              font-size: 14px;
              line-height: 1.8;
              color: #8a747b;
              margin-top: 25px;
            ">
              Thank you for supporting handmade creations.
              We can't wait to share something special with you!
            </p>

            <p style="
              color: #a66b70;
              font-size: 15px;
              font-weight: bold;
              margin-top: 25px;
            ">
              With love,<br />
              The Cozy Stitch Team
            </p>

          </div>
        `,
      });

      console.log(`Welcome email sent to ${cleanEmail}`);
    } catch (emailError) {
      // Email failure should not undo successful registration
      console.error("Welcome email failed:", emailError.message);
    }

    return res.status(201).json({
      message: "Registration successful. Welcome to The Cozy Stitch!",
      userId: result.insertId,
    });
  } catch (error) {
    console.error("Registration Error:", error.message);

    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        message: "Email is already registered.",
      });
    }

    return res.status(500).json({
      message: "Registration failed. Please try again later.",
    });
  }
};

//**==========================================
//**LOGIN USER WITH ATTEMPT LIMIT
//**==========================================
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body || {};

    if (
      typeof email !== "string" ||
      typeof password !== "string" ||
      !email.trim() ||
      !password
    ) {
      return res.status(400).json({
        message: "Email and password are required.",
      });
    }

    const cleanEmail = email.trim().toLowerCase();

    if (cleanEmail.length > 254 || password.length > 256) {
      return res.status(400).json({
        message: "Invalid login details.",
      });
    }

    if (!process.env.JWT_SECRET) {
      console.error("JWT_SECRET is missing.");

      return res.status(500).json({
        message: "Login service is temporarily unavailable.",
      });
    }

    //* GET CLIENT IP
    const ipAddress = String(
      req.ip || req.socket?.remoteAddress || "unknown",
    ).slice(0, 45);

    //* CHECK EXISTING LOGIN ATTEMPTS
    const [attemptRows] = await db.query(
      `SELECT attempts, locked_until,
                    (locked_until > NOW()) AS is_locked,
                    GREATEST(
                        0,
                        TIMESTAMPDIFF(SECOND, NOW(), locked_until)
                    ) AS remaining_seconds
             FROM login_attempts
             WHERE email = ? AND ip_address = ?
             LIMIT 1`,
      [cleanEmail, ipAddress],
    );

    const attemptData = attemptRows[0];

    if (attemptData?.is_locked) {
      const remainingMinutes = Math.ceil(
        Number(attemptData.remaining_seconds) / 60,
      );

      return res.status(429).json({
        message: `Too many incorrect attempts. Please try again after ${remainingMinutes} minute(s).`,
        locked: true,
        remainingSeconds: Number(attemptData.remaining_seconds),
      });
    }

    //* FIND USER
    const [users] = await db.query(
      `SELECT id, name, email, password, role
             FROM users
             WHERE email = ?
             LIMIT 1`,
      [cleanEmail],
    );

    //* USE A DUMMY HASH TO REDUCE EMAIL-ENUMERATION TIMING DIFFERENCES
    const dummyHash =
      "$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6ZJ6M5r5Wf7K5GQmYfQY7Y8G4qK6e";
    const user = users[0];

    const isMatch = await bcrypt.compare(password, user?.password || dummyHash);

    if (!user || !isMatch) {
      const currentAttempts = Number(attemptData?.attempts || 0) + 1;
      const isNowLocked = currentAttempts >= MAX_LOGIN_ATTEMPTS;

      if (isNowLocked) {
        await db.query(
          `INSERT INTO login_attempts
                        (email, ip_address, attempts, locked_until)
                     VALUES (?, ?, ?, DATE_ADD(NOW(), INTERVAL ? MINUTE))
                     ON DUPLICATE KEY UPDATE
                        attempts = VALUES(attempts),
                        locked_until = VALUES(locked_until)`,
          [cleanEmail, ipAddress, currentAttempts, LOCK_DURATION_MINUTES],
        );

        return res.status(429).json({
          message:
            "You have entered an incorrect password 3 times. Login is locked for 5 minutes.",
          locked: true,
          remainingSeconds: LOCK_DURATION_MINUTES * 60,
        });
      }

      await db.query(
        `INSERT INTO login_attempts
                    (email, ip_address, attempts, locked_until)
                 VALUES (?, ?, ?, NULL)
                 ON DUPLICATE KEY UPDATE
                    attempts = VALUES(attempts),
                    locked_until = NULL`,
        [cleanEmail, ipAddress, currentAttempts],
      );

      return res.status(401).json({
        message: `Invalid email or password. ${MAX_LOGIN_ATTEMPTS - currentAttempts} attempt(s) remaining.`,
        attemptsRemaining: MAX_LOGIN_ATTEMPTS - currentAttempts,
      });
    }

    //* CLEAR FAILED ATTEMPTS AFTER SUCCESSFUL LOGIN
    await db.query(
      `DELETE FROM login_attempts
             WHERE email = ? AND ip_address = ?`,
      [cleanEmail, ipAddress],
    );

    //* GENERATE JWT
    const userRole = user.role || "customer";

    const token = jwt.sign(
      {
        id: user.id,
        role: userRole,
      },
      process.env.JWT_SECRET,
      {
        expiresIn: "1d",
      },
    );

    return res.status(200).json({
      message: "Login successful.",
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: userRole,
      },
    });
  } catch (error) {
    console.error("Login Error:", error.message);

    return res.status(500).json({
      message: "Login failed. Please try again later.",
    });
  }
};
