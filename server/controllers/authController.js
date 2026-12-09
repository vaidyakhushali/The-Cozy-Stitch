const { db } = require("../config/db");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

//* LOGIN SECURITY SETTINGS
const MAX_LOGIN_ATTEMPTS = 3;
const LOCK_DURATION_MINUTES = 5;

//* REGISTER NEW USER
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

    return res.status(201).json({
      message: "Registration successful.",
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
