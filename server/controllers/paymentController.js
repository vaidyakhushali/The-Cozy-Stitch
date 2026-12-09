const { db } = require("../config/db");

const getStripe = () => {
  if (!process.env.STRIPE_SECRET_KEY) {
    throw new Error("Stripe secret key is not configured.");
  }

  return require("stripe")(process.env.STRIPE_SECRET_KEY);
};

//**==========================================
//**RELEASE COUPON RESERVATION
//**==========================================

const releaseReservedCoupon = async (connection, orderId, couponCode) => {
  if (!couponCode) return;

  await connection.execute(
    `UPDATE newsletter_subscribers
     SET coupon_reserved_order_id = NULL
     WHERE coupon_code = ?
       AND coupon_reserved_order_id = ?
       AND coupon_redeemed_at IS NULL`,
    [couponCode, orderId],
  );
};

//**==========================================
//**MARK COUPON AS REDEEMED
//**==========================================

const redeemReservedCoupon = async (connection, orderId, couponCode) => {
  if (!couponCode) return;

  const [result] = await connection.execute(
    `UPDATE newsletter_subscribers
     SET coupon_redeemed_at = NOW(),
         coupon_reserved_order_id = NULL
     WHERE coupon_code = ?
       AND coupon_reserved_order_id = ?
       AND coupon_redeemed_at IS NULL`,
    [couponCode, orderId],
  );

  if (result.affectedRows === 0) {
    console.error(
      `Coupon redemption could not be confirmed for order ${orderId}.`,
    );
  }
};

//**==========================================
//**MARK ORDER AS PAID SAFELY
//**==========================================

const markOrderPaid = async ({
  orderId,
  userId,
  sessionId,
  paymentIntentId
}) => {
  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    const [orders] = await connection.execute(
      `SELECT id, status, payment_status, coupon_code
       FROM orders
       WHERE id = ?
         AND user_id = ?
         AND stripe_checkout_session_id = ?
       LIMIT 1
       FOR UPDATE`,
      [orderId, userId, sessionId],
    );

    if (orders.length === 0) {
      await connection.rollback();
      return false;
    }

    const order = orders[0];

    await connection.execute(
      `UPDATE orders
       SET payment_status = 'paid',
           status = CASE
             WHEN status = 'Pending Payment' THEN 'Processing'
             ELSE status
           END,
           stripe_payment_intent_id = ?,
           paid_at = COALESCE(paid_at, NOW())
       WHERE id = ?
         AND user_id = ?
         AND stripe_checkout_session_id = ?`,
      [paymentIntentId, orderId, userId, sessionId],
    );

    //* Redeem the coupon only after successful payment.
    await redeemReservedCoupon(
      connection,
      orderId,
      order.coupon_code,
    );

    await connection.commit();

    return {
      success: true,
      wasCancelled: order.status === "Cancelled",
    };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
};

//**==========================================
//**RESTORE RESERVED STOCK AND RELEASE COUPON
//**==========================================

const releaseReservedStock = async ({
  orderId,
  sessionId,
  paymentStatus,
}) => {
  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    const [orders] = await connection.execute(
      `SELECT id, status, payment_status, stock_reserved, coupon_code
       FROM orders
       WHERE id = ?
         AND stripe_checkout_session_id = ?
       LIMIT 1
       FOR UPDATE`,
      [orderId, sessionId],
    );

    if (orders.length === 0) {
      await connection.commit();
      return false;
    }

    const order = orders[0];

    //* Never restore stock or release a coupon for a paid order.
    if (order.payment_status === "paid") {
      await connection.commit();
      return false;
    }

    //* Restore stock only if it was actually reserved.
    if (Number(order.stock_reserved) === 1) {
      const [items] = await connection.execute(
        `SELECT product_id, quantity
         FROM order_items
         WHERE order_id = ?`,
        [order.id],
      );

      for (const item of items) {
        const productId = Number(item.product_id);
        const quantity = Number(item.quantity);

        if (
          Number.isInteger(productId) &&
          productId > 0 &&
          Number.isInteger(quantity) &&
          quantity > 0
        ) {
          await connection.execute(
            `UPDATE products
             SET stock = stock + ?
             WHERE id = ?`,
            [quantity, productId],
          );
        }
      }
    }

    await connection.execute(
      `UPDATE orders
       SET payment_status = ?,
           status = CASE
             WHEN status = 'Pending Payment' THEN 'Cancelled'
             ELSE status
           END,
           stock_reserved = 0
       WHERE id = ?
         AND stripe_checkout_session_id = ?
         AND COALESCE(payment_status, 'unpaid') <> 'paid'`,
      [paymentStatus, order.id, sessionId],
    );

    //* Make the coupon available again if payment did not succeed.
    await releaseReservedCoupon(
      connection,
      order.id,
      order.coupon_code,
    );

    await connection.commit();

    console.log(
      `Stock and coupon reservation released for order ${order.id}. Payment status: ${paymentStatus}`,
    );

    return true;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
};

//**==========================================
//**CREATE STRIPE CHECKOUT SESSION
//**==========================================

const createCheckoutSession = async (req, res) => {
  try {
    const stripe = getStripe();
    const userId = req.user.id;
    const { orderId } = req.body || {};

    if (!orderId) {
      return res.status(400).json({
        message: "Order ID is required.",
      });
    }

    const [orders] = await db.execute(
      `SELECT id, order_number, user_id, email, total,
              status, payment_status, stripe_checkout_session_id
       FROM orders
       WHERE id = ? AND user_id = ?
       LIMIT 1`,
      [orderId, userId],
    );

    if (orders.length === 0) {
      return res.status(404).json({
        message: "Order not found.",
      });
    }

    const order = orders[0];

    if (order.payment_status === "paid") {
      return res.status(400).json({
        message: "This order has already been paid.",
      });
    }

    if (order.status === "Cancelled") {
      return res.status(400).json({
        message: "This order has been cancelled.",
      });
    }

    if (order.status !== "Pending Payment") {
      return res.status(400).json({
        message: "This order is not available for payment.",
      });
    }

    //* Reuse an existing open checkout session.
    if (order.stripe_checkout_session_id) {
      const existingSession = await stripe.checkout.sessions.retrieve(
        order.stripe_checkout_session_id,
      );

      if (existingSession.status === "open" && existingSession.url) {
        return res.status(200).json({
          url: existingSession.url,
          sessionId: existingSession.id,
        });
      }

      if (existingSession.status === "complete") {
        return res.status(409).json({
          message:
            "Payment is being confirmed. Please check your order shortly.",
        });
      }

      if (existingSession.status === "expired") {
        await releaseReservedStock({
          orderId: order.id,
          sessionId: existingSession.id,
          paymentStatus: "expired",
        });

        return res.status(409).json({
          message:
            "This payment session has expired. Please place a new order.",
        });
      }
    }

    const amountInPaise = Math.round(Number(order.total) * 100);

    if (!Number.isSafeInteger(amountInPaise) || amountInPaise < 50) {
      return res.status(400).json({
        message: "Invalid order amount.",
      });
    }

    const frontendUrl = process.env.FRONTEND_URL?.replace(/\/+$/, "");

    if (!frontendUrl) {
      throw new Error("Frontend URL is not configured.");
    }

    const session = await stripe.checkout.sessions.create({
      mode: "payment",

      line_items: [
        {
          price_data: {
            currency: "inr",
            product_data: {
              name: `The Cozy Stitch - Order ${order.order_number}`,
              description: "Handmade crochet order",
            },
            unit_amount: amountInPaise,
          },
          quantity: 1,
        },
      ],

      customer_email: order.email,

      client_reference_id: String(order.id),

      metadata: {
        orderId: String(order.id),
        userId: String(userId),
        orderNumber: order.order_number,
      },

      success_url: `${frontendUrl}/order-success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${frontendUrl}/checkout?payment=cancelled&order_id=${order.id}`,
    });

    //* Save the session only if the order is still pending.
    const [updateResult] = await db.execute(
      `UPDATE orders
       SET stripe_checkout_session_id = ?
       WHERE id = ?
         AND user_id = ?
         AND status = 'Pending Payment'
         AND COALESCE(payment_status, 'unpaid') <> 'paid'`,
      [session.id, order.id, userId],
    );

    if (updateResult.affectedRows === 0) {
      await stripe.checkout.sessions.expire(session.id);

      return res.status(409).json({
        message: "This order is no longer available for payment.",
      });
    }

    return res.status(200).json({
      url: session.url,
      sessionId: session.id,
    });
  } catch (error) {
    console.error("Stripe Checkout Error:", error.message);

    return res.status(500).json({
      message: "Unable to start payment. Please try again.",
    });
  }
};

//**==========================================
//**VERIFY STRIPE CHECKOUT SESSION
//**==========================================

const verifyCheckoutSession = async (req, res) => {
  try {
    const stripe = getStripe();
    const userId = req.user.id;
    const { sessionId } = req.body || {};

    if (!sessionId) {
      return res.status(400).json({
        message: "Stripe session ID is required.",
      });
    }

    const session = await stripe.checkout.sessions.retrieve(sessionId);

    const orderId = session.metadata?.orderId;
    const sessionUserId = session.metadata?.userId;

    if (!orderId || String(sessionUserId) !== String(userId)) {
      return res.status(403).json({
        message: "Invalid payment session.",
      });
    }

    const [orders] = await db.execute(
      `SELECT id, order_number, user_id, total, status,
              payment_status, stripe_checkout_session_id
       FROM orders
       WHERE id = ? AND user_id = ?
       LIMIT 1`,
      [orderId, userId],
    );

    if (orders.length === 0) {
      return res.status(404).json({
        message: "Order not found.",
      });
    }

    const order = orders[0];

    if (order.stripe_checkout_session_id !== session.id) {
      return res.status(403).json({
        message: "Payment session does not match this order.",
      });
    }

    const expectedAmount = Math.round(Number(order.total) * 100);

    if (
      session.currency !== "inr" ||
      Number(session.amount_total) !== expectedAmount
    ) {
      return res.status(400).json({
        message: "Payment amount verification failed.",
      });
    }

    //* Handle expired sessions even if the webhook has not arrived.
    if (session.status === "expired") {
      await releaseReservedStock({
        orderId: order.id,
        sessionId: session.id,
        paymentStatus: "expired",
      });

      return res.status(409).json({
        verified: false,
        message: "This payment session has expired.",
      });
    }

    if (session.payment_status !== "paid" || session.status !== "complete") {
      if (order.status === "Cancelled") {
        return res.status(409).json({
          verified: false,
          message: "This order has been cancelled.",
        });
      }

      return res.status(200).json({
        verified: false,
        paymentStatus: session.payment_status || "unpaid",
        message: "Payment has not been confirmed yet.",
      });
    }

    const paymentIntentId =
      typeof session.payment_intent === "string"
        ? session.payment_intent
        : session.payment_intent?.id || null;

    const paymentResult = await markOrderPaid({
      orderId: order.id,
      userId,
      sessionId: session.id,
      paymentIntentId,
    });

    if (!paymentResult) {
      return res.status(404).json({
        verified: false,
        message: "Order could not be confirmed.",
      });
    }

    if (paymentResult.wasCancelled) {
      return res.status(200).json({
        verified: true,
        paymentStatus: "paid",
        orderId: order.id,
        orderNumber: order.order_number,
        status: "Cancelled",
        message:
          "Payment was received for a cancelled order. Please contact support to arrange a refund.",
      });
    }

    return res.status(200).json({
      verified: true,
      paymentStatus: "paid",
      orderId: order.id,
      orderNumber: order.order_number,
      message: "Payment verified successfully.",
    });
  } catch (error) {
    console.error("Stripe Payment Verification Error:", error.message);

    return res.status(500).json({
      message: "Unable to verify payment. Please try again.",
    });
  }
};

//**==========================================
//**HANDLE STRIPE WEBHOOK
//**==========================================

const handleStripeWebhook = async (req, res) => {
  let event;

  try {
    const stripe = getStripe();
    const signature = req.headers["stripe-signature"];
    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

    if (!webhookSecret) {
      throw new Error("Stripe webhook secret is not configured.");
    }

    event = stripe.webhooks.constructEvent(
      req.body,
      signature,
      webhookSecret,
    );
  } catch (error) {
    console.error("Stripe Webhook Verification Error:", error.message);

    return res.status(400).send("Invalid Stripe webhook signature.");
  }

  try {
    const session = event.data.object;

    //**==========================================
    //**PAYMENT COMPLETED
    //**==========================================

    if (event.type === "checkout.session.completed") {
      if (session.payment_status === "paid") {
        const orderId = session.metadata?.orderId;
        const userId = session.metadata?.userId;

        const paymentIntentId =
          typeof session.payment_intent === "string"
            ? session.payment_intent
            : session.payment_intent?.id || null;

        if (orderId && userId) {
          const [orders] = await db.execute(
            `SELECT id, total, status
             FROM orders
             WHERE id = ?
               AND user_id = ?
               AND stripe_checkout_session_id = ?
             LIMIT 1`,
            [orderId, userId, session.id],
          );

          if (orders.length > 0) {
            const expectedAmount = Math.round(
              Number(orders[0].total) * 100,
            );

            if (
              session.currency === "inr" &&
              Number(session.amount_total) === expectedAmount
            ) {
              const paymentResult = await markOrderPaid({
                orderId,
                userId,
                sessionId: session.id,
                paymentIntentId,
              });

              if (paymentResult?.wasCancelled) {
                console.error(
                  "Payment received for a cancelled order. Refund review required:",
                  orderId,
                );
              }
            } else {
              console.error(
                "Stripe webhook amount or currency mismatch:",
                session.id,
              );
            }
          }
        }
      }
    }

    //**==========================================
    //**PAYMENT FAILED OR SESSION EXPIRED
    //**==========================================

    if (
      event.type === "checkout.session.async_payment_failed" ||
      event.type === "checkout.session.expired"
    ) {
      const orderId = session.metadata?.orderId;

      if (orderId) {
        const paymentStatus =
          event.type === "checkout.session.expired"
            ? "expired"
            : "failed";

        await releaseReservedStock({
          orderId,
          sessionId: session.id,
          paymentStatus,
        });
      }
    }

    return res.status(200).json({
      received: true,
    });
  } catch (error) {
    console.error("Stripe Webhook Processing Error:", error.message);

    return res.status(500).json({
      message: "Webhook processing failed.",
    });
  }
};

module.exports = {
  createCheckoutSession,
  verifyCheckoutSession,
  handleStripeWebhook,
};
