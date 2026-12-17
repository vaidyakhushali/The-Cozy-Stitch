const { db } = require("../config/db");
const bcrypt = require("bcryptjs");
const crypto = require("crypto");
const sendEmail = require("../utils/emailService");

//**==========================================
//**FORGOT PASSWORD
//**==========================================

exports.forgotPassword = async (req, res) => {
  try {
    const email = req.body.email?.trim().toLowerCase();

    if (!email) {
      return res.status(400).json({
        message: "Please enter your email address.",
      });
    }

    const [users] = await db.query(
      "SELECT id, name, email FROM users WHERE email = ?",
      [email],
    );

    //* Always return the same response to avoid revealing registered emails.
    const successMessage =
      "If an account exists with this email, a password reset link has been sent.";

    if (users.length === 0) {
      return res.status(200).json({ message: successMessage });
    }

    const user = users[0];

    //* Generate a secure random token.
    const resetToken = crypto.randomBytes(32).toString("hex");

    //* Store only the hashed token in the database.
    const tokenHash = crypto
      .createHash("sha256")
      .update(resetToken)
      .digest("hex");

    //* Remove previous unused reset links for this user.
    await db.query(
      "DELETE FROM password_resets WHERE user_id = ? AND used_at IS NULL",
      [user.id],
    );

    //* Token expires after 15 minutes.
    await db.query(
      `INSERT INTO password_resets (user_id, token_hash, expires_at)
       VALUES (?, ?, DATE_ADD(NOW(), INTERVAL 15 MINUTE))`,
      [user.id, tokenHash],
    );

    const frontendUrl = (
      process.env.FRONTEND_URL || "http://localhost:5173"
    ).replace(/\/+$/, "");

    const resetLink = `${frontendUrl}/reset-password/${resetToken}`;

    await sendEmail({
      to: user.email,
      subject: "Reset Your Password - The Cozy Stitch",
      textContent: `Hello ${user.name || "there"},

We received a request to reset your password.

Open this link to create a new password:
${resetLink}

This link expires in 15 minutes. If you did not request this, you can ignore this email.

The Cozy Stitch`,
      htmlContent: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 30px; color: #2b2024;">
          <h2 style="color: #a66b70;">Reset Your Password</h2>
          <p>Hello ${user.name || "there"},</p>
          <p>We received a request to reset your password.</p>
          <p>Click the button below to create a new password:</p>
          <a href="${resetLink}"
             style="display: inline-block; padding: 14px 25px; background: #a66b70; color: white; text-decoration: none; border-radius: 6px;">
            Reset Password
          </a>
          <p style="margin-top: 25px;">This link expires in 15 minutes.</p>
          <p>If you did not request this, you can safely ignore this email.</p>
          <p>The Cozy Stitch</p>
        </div>
      `,
    });

    return res.status(200).json({ message: successMessage });
  } catch (error) {
    console.error("Forgot password error:", error);

    return res.status(500).json({
      message:
        "Unable to send the reset email right now. Please try again later.",
    });
  }
};

//**==========================================
//**RESET PASSWORD
//**==========================================

exports.resetPassword = async (req, res) => {
  const { token, password } = req.body;

  if (!token || !password) {
    return res.status(400).json({
      message: "Reset token and new password are required.",
    });
  }

  if (password.length < 6 || Buffer.byteLength(password, "utf8") > 72) {
    return res.status(400).json({
      message:
        "Password must be at least 6 characters and no more than 72 bytes.",
    });
  }

  const connection = await db.getConnection();

  try {
    const tokenHash = crypto.createHash("sha256").update(token).digest("hex");

    await connection.beginTransaction();

    const [resets] = await connection.query(
      `SELECT id, user_id
       FROM password_resets
       WHERE token_hash = ?
         AND used_at IS NULL
         AND expires_at > NOW()
       LIMIT 1
       FOR UPDATE`,
      [tokenHash],
    );

    if (resets.length === 0) {
      await connection.rollback();

      return res.status(400).json({
        message:
          "This reset link is invalid or has expired. Please request a new one.",
      });
    }

    const reset = resets[0];

    // Get the user's current hashed password
    const [userRows] = await connection.query(
      "SELECT password, email FROM users WHERE id = ?",
      [reset.user_id],
    );

    if (userRows.length === 0) {
      await connection.rollback();

      return res.status(404).json({
        message: "User account not found.",
      });
    }

    const currentHashedPassword = userRows[0].password;

    // Check whether the new password is the same as the current password
    const isSamePassword = await bcrypt.compare(
      password,
      currentHashedPassword,
    );

    if (isSamePassword) {
      await connection.rollback();

      return res.status(400).json({
        message:
          "You cannot reuse your current password. Please choose a different password.",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    await connection.query("UPDATE users SET password = ? WHERE id = ?", [
      hashedPassword,
      reset.user_id,
    ]);
    //**CLEAR PREVIOUS LOGIN LOCKOUTS AFTER PASSWORD RESET
    // Clear previous login lockouts after password reset
    await connection.query("DELETE FROM login_attempts WHERE email = ?", [
      userRows[0].email,
    ]);

    await connection.query("DELETE FROM login_attempts WHERE email = ?", [
      userRows[0].email,
    ]);

    await connection.query(
      "UPDATE password_resets SET used_at = NOW() WHERE id = ?",
      [reset.id],
    );

    //** Invalidate any other outstanding reset links for this user.
    await connection.query(
      "UPDATE password_resets SET used_at = NOW() WHERE user_id = ? AND used_at IS NULL",
      [reset.user_id],
    );

    await connection.commit();

    return res.status(200).json({
      message: "Your password has been reset successfully. You can now log in.",
    });
  } catch (error) {
    await connection.rollback();
    console.error("Reset password error:", error);

    return res.status(500).json({
      message: "Unable to reset your password. Please try again.",
    });
  } finally {
    connection.release();
  }
};
