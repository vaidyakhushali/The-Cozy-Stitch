async function sendEmail({ to, subject, htmlContent, textContent }) {
  const apiKey = process.env.BREVO_API_KEY;
  const senderEmail = process.env.BREVO_SENDER_EMAIL;
  const senderName = process.env.BREVO_SENDER_NAME || "The Cozy Stitch";

  if (!apiKey || !senderEmail) {
    throw new Error("Brevo email settings are missing.");
  }

  const response = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: {
      accept: "application/json",
      "api-key": apiKey,
      "content-type": "application/json",
    },
    body: JSON.stringify({
      sender: {
        name: senderName,
        email: senderEmail,
      },
      to: [{ email: to }],
      subject,
      htmlContent,
      textContent,
    }),
  });

  if (!response.ok) {
    const error = await response.text();
    console.error("Brevo email error:", error);
    throw new Error("Unable to send email.");
  }

  return true;
}

//*SEND DELIVERY / RETURN OTP
async function sendOtpEmail({ email, otp, orderNumber, purpose }) {
  const isDelivery = purpose === "delivery";

  const subject = isDelivery
    ? "Your Delivery OTP - The Cozy Stitch"
    : "Your Return Pickup OTP - The Cozy Stitch";

  const title = isDelivery
    ? "Delivery Verification"
    : "Return Pickup Verification";

  const message = isDelivery
    ? "Share this OTP with the delivery person only when your order is handed over."
    : "Share this OTP with the pickup person only when your product is collected.";

  return sendEmail({
    to: email,
    subject,
    htmlContent: `
      <div style="font-family:Arial;padding:30px;background:#f8f5ef;text-align:center;">
        <h1 style="color:#756b55;">The Cozy Stitch</h1>
        <h2>${title}</h2>
        <p>Order: <strong>${orderNumber}</strong></p>
        <h1 style="letter-spacing:8px;color:#756b55;">${otp}</h1>
        <p>This OTP is valid for 10 minutes.</p>
        <p>${message}</p>
        <p>With love,<br/>The Cozy Stitch Team</p>
      </div>
    `,
    textContent: `
${title}
Order: ${orderNumber}
Your OTP: ${otp}
Valid for 10 minutes.
${message}
The Cozy Stitch Team
    `,
  });
}

//*BACKWARD-COMPATIBLE EXPORTS
module.exports = sendEmail;
module.exports.sendEmail = sendEmail;
module.exports.sendOtpEmail = sendOtpEmail;
