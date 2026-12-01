
const express = require("express");
const router = express.Router();

const {
  createCheckoutSession,
  verifyCheckoutSession,
} = require("../controllers/paymentController");

const authMiddleware = require("../middlewares/authMiddleware");

// Create Stripe Checkout Session
router.post(
  "/create-checkout-session",
  authMiddleware,
  createCheckoutSession
);

// Verify Stripe Checkout Session
router.post(
  "/verify-session",
  authMiddleware,
  verifyCheckoutSession
);

module.exports = router;
