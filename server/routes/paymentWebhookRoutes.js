
const express = require("express");
const router = express.Router();

const {
  handleStripeWebhook,
} = require("../controllers/paymentController");

// Stripe requires the original raw request body
// for webhook signature verification.
router.post(
  "/",
  express.raw({ type: "application/json" }),
  handleStripeWebhook
);

module.exports = router;
