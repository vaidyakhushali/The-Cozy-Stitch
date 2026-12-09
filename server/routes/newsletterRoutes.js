const express = require("express");
const router = express.Router();
const crypto = require("crypto");

const { db } = require("../config/db");

//**Send coupon email through Brevo
async function sendCouponEmail(email, couponCode) {
  const apiKey = process.env.BREVO_API_KEY;
  const senderEmail = process.env.BREVO_SENDER_EMAIL;
  const senderName = process.env.BREVO_SENDER_NAME || "The Cozy Stitch";

  if (!apiKey || !senderEmail) {
    throw new Error("Brevo email settings are missing in .env");
  }

  const emailData = {
    sender: {
      name: senderName,
      email: senderEmail,
    },
    to: [
      {
        email,
      },
    ],
    subject: "Your 10% Welcome Gift from The Cozy Stitch!",
    htmlContent: `
            <div style="font-family: Arial, sans-serif; background:#f8f5ef; padding:35px 15px; color:#42382f;">
                <div style="max-width:520px; margin:auto; background:#ffffff; padding:35px; text-align:center; border-radius:12px;">
                    <h1 style="font-family:Georgia,serif; color:#756b55;">
                        The Cozy Stitch
                    </h1>

                    <p style="font-size:13px; letter-spacing:2px; color:#9a8b75;">
                        A LITTLE GIFT FOR YOU
                    </p>

                    <h2 style="font-family:Georgia,serif; font-size:27px;">
                        Welcome to our family!
                    </h2>

                    <p style="font-size:15px; line-height:1.7;">
                        Thank you for joining The Cozy Stitch family.
                        Here's a special welcome gift for your first order.
                    </p>

                    <div style="background:#f3efe7; padding:22px; margin:25px 0; border-radius:8px;">
                        <p style="font-size:14px; margin:0;">
                            ENJOY
                        </p>

                        <h1 style="font-size:38px; margin:8px 0; color:#756b55;">
                            10% OFF
                        </h1>

                        <p style="font-size:13px; margin-bottom:12px;">
                            Your first purchase
                        </p>

                        <div style="display:inline-block; padding:12px 22px; border:1px dashed #8c806b; font-size:19px; font-weight:bold; letter-spacing:2px;">
                            ${couponCode}
                        </div>
                    </div>

                    <p style="font-size:13px; line-height:1.7;">
                        Use this unique coupon with the same email address
                        you used to subscribe.
                    </p>

                    <p style="font-size:13px; line-height:1.7;">
                        Minimum order: ₹499<br/>
                        Maximum discount: ₹300<br/>
                        Valid for one first-order redemption only.
                    </p>

                    <p style="font-size:14px; margin-top:30px;">
                        With love,<br/>
                        <strong>The Cozy Stitch Team</strong>
                    </p>
                </div>
            </div>
        `,
    textContent: `
Welcome to The Cozy Stitch family!

Enjoy 10% OFF your first order.

Your unique coupon code: ${couponCode}

Minimum order: ₹499
Maximum discount: ₹300

Use this coupon with the same email address you used to subscribe.
Valid for one first-order redemption only.

With love,
The Cozy Stitch Team
        `,
  };

  const response = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: {
      accept: "application/json",
      "api-key": apiKey,
      "content-type": "application/json",
    },
    body: JSON.stringify(emailData),
  });
  
  if (!response.ok) {
    const errorText = await response.text();

    console.error("Brevo email error:", errorText);

    throw new Error("Unable to send the welcome coupon email.");
  }

  return true;
}

//**POST: Subscribe to newsletter
router.post("/subscribe", async (req, res) => {
  try {
    const { email } = req.body;

    if (!email || !email.trim()) {
      return res.status(400).json({
        success: false,
        message: "Please enter your email address.",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailPattern.test(normalizedEmail)) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid email address.",
      });
    }

    //* Check whether the email is already subscribed
    const [existingRows] = await db.execute(
      `SELECT id, email, coupon_code, coupon_sent_at
             FROM newsletter_subscribers
             WHERE email = ?
             LIMIT 1`,
      [normalizedEmail],
    );

    let subscriber;

    if (existingRows.length > 0) {
      subscriber = existingRows[0];

      //* Do not send another coupon if it was already sent
      if (subscriber.coupon_sent_at) {
        return res.status(200).json({
          success: true,
          alreadySubscribed: true,
          message:
            "You are already subscribed! Please check your email for your welcome gift.",
        });
      }
    } else {
      //* Generate a unique coupon for this subscriber
      const newCouponCode = `COZY10-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;

      try {
        const [insertResult] = await db.execute(
          `INSERT INTO newsletter_subscribers
                     (email, coupon_code)
                     VALUES (?, ?)`,
          [normalizedEmail, newCouponCode],
        );

        subscriber = {
          id: insertResult.insertId,
          email: normalizedEmail,
          coupon_code: newCouponCode,
          coupon_sent_at: null,
        };
      } catch (error) {
        //* Handle two simultaneous subscriptions for the same email
        if (error.code !== "ER_DUP_ENTRY") {
          throw error;
        }

        const [rows] = await db.execute(
          `SELECT id, email, coupon_code, coupon_sent_at
                     FROM newsletter_subscribers
                     WHERE email = ?
                     LIMIT 1`,
          [normalizedEmail],
        );

        if (!rows.length) {
          throw error;
        }

        subscriber = rows[0];

        if (subscriber.coupon_sent_at) {
          return res.status(200).json({
            success: true,
            alreadySubscribed: true,
            message:
              "You are already subscribed! Please check your email for your welcome gift.",
          });
        }
      }
    }

    //* Create a coupon if an older subscriber has no coupon yet
    if (!subscriber.coupon_code) {
      const newCouponCode = `COZY10-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;

      await db.execute(
        `UPDATE newsletter_subscribers
                 SET coupon_code = ?
                 WHERE id = ?`,
        [newCouponCode, subscriber.id],
      );

      subscriber.coupon_code = newCouponCode;
    }

    //* Send the coupon to this exact email address
    await sendCouponEmail(normalizedEmail, subscriber.coupon_code);

    //* Mark the coupon email as sent
    await db.execute(
      `UPDATE newsletter_subscribers
             SET coupon_sent_at = NOW()
             WHERE id = ?
               AND coupon_sent_at IS NULL`,
      [subscriber.id],
    );

    return res.status(201).json({
      success: true,
      message:
        "Welcome to The Cozy Stitch family! Your special coupon has been sent to your email.",
    });
  } catch (error) {
    console.error("Newsletter subscription error:", error.message);

    return res.status(500).json({
      success: false,
      message:
        "Your subscription could not be completed right now. Please try again later.",
    });
  }
});

module.exports = router;
