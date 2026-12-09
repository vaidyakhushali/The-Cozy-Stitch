const { db } = require("../config/db");
const crypto = require("crypto");
const { normalizeGiftDetails } = require("../utils/giftPricing");

const {
  createNotification,
  notifyAdmins,
} = require("./notificationController");

const { sendOtpEmail } = require("../utils/emailService");
//*GENERATE SECURE OTP
const generateOtp = () => {
  return crypto.randomInt(100000, 1000000).toString();
};

//*HASH OTP BEFORE DATABASE STORAGE
const hashOtp = (otp) => {
  return crypto.createHash("sha256").update(otp).digest("hex");
};

//*SAFELY COMPARE OTP HASHES
const compareOtp = (enteredOtp, storedHash) => {
  const enteredHash = Buffer.from(hashOtp(enteredOtp), "hex");
  const savedHash = Buffer.from(storedHash, "hex");

  return (
    enteredHash.length === savedHash.length &&
    crypto.timingSafeEqual(enteredHash, savedHash)
  );
};
//*GENERATE ORDER NUMBER
const generateOrderNumber = () => {
  return `CS${Date.now()}${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
};

//*VALIDATE CUSTOMER DETAILS
const validateCustomer = (customer) => {
  if (!customer || typeof customer !== "object") return false;

  const requiredFields = ["fullName", "email", "phone", "address"];

  return requiredFields.every(
    (field) => typeof customer[field] === "string" && customer[field].trim(),
  );
};

//*VALIDATE NEWSLETTER COUPON
const validateNewsletterCoupon = async (
  connection,
  couponCode,
  email,
  subtotal,
) => {
  if (!couponCode) {
    return { valid: true, discount: 0, coupon: null };
  }

  if (subtotal < 499) {
    throw new Error("Your order must be at least ₹499 to use this coupon.");
  }

  const [coupons] = await connection.execute(
    `SELECT id, email, coupon_code, coupon_sent_at,
            coupon_redeemed_at, coupon_reserved_order_id
     FROM newsletter_subscribers
     WHERE coupon_code = ?
       AND email = ?
     LIMIT 1
     FOR UPDATE`,
    [couponCode, email],
  );

  if (coupons.length === 0) {
    throw new Error(
      "Invalid coupon code. Please use the code sent to your subscribed email.",
    );
  }

  const coupon = coupons[0];

  if (!coupon.coupon_sent_at) {
    throw new Error("This coupon has not been sent to your email yet.");
  }

  if (coupon.coupon_redeemed_at) {
    throw new Error("This coupon has already been used.");
  }

  if (coupon.coupon_reserved_order_id) {
    throw new Error("This coupon is already reserved for another order.");
  }

  const discount = Number(Math.min(subtotal * 0.1, 300).toFixed(2));

  return {
    valid: true,
    discount,
    coupon: coupon.coupon_code,
    subscriberId: coupon.id,
  };
};

//*PLACE A NEW ORDER
const createOrder = async (req, res) => {
  let connection;

  try {
    const { customer, items, paymentMethod, couponCode } = req.body || {};

    if (!req.user || !req.user.id) {
      return res.status(401).json({
        message: "Please login to place an order.",
      });
    }

    if (!["stripe", "cod"].includes(paymentMethod)) {
      return res.status(400).json({
        message: "Please select a valid payment method.",
      });
    }

    if (!validateCustomer(customer)) {
      return res.status(400).json({
        message: "Please provide valid customer details.",
      });
    }

    const normalizedEmail = customer.email.trim().toLowerCase();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(normalizedEmail)) {
      return res.status(400).json({
        message: "Please enter a valid email address.",
      });
    }

    if (!Array.isArray(items) || items.length === 0 || items.length > 50) {
      return res.status(400).json({
        message: "Please provide valid order items.",
      });
    }

    const normalizedCoupon = String(couponCode || "")
      .trim()
      .toUpperCase();

    connection = await db.getConnection();
    await connection.beginTransaction();

    //*LOCK CUSTOMER ROW
    const [users] = await connection.execute(
      "SELECT id FROM users WHERE id = ? FOR UPDATE",
      [req.user.id],
    );

    if (users.length === 0) {
      await connection.rollback();

      return res.status(404).json({
        message: "Customer account not found.",
      });
    }

    let orderSubtotal = 0;
    let orderSavings = 0;

    const verifiedItems = [];

    for (const item of items) {
      if (!item || typeof item !== "object" || Array.isArray(item)) {
        await connection.rollback();

        return res.status(400).json({
          message: "Invalid product or gifting details.",
        });
      }

      const productId = Number(item.id);
      const quantity = Number(item.quantity ?? 1);
      const giftDetails = normalizeGiftDetails(item);

      if (
        !Number.isInteger(productId) ||
        productId <= 0 ||
        !Number.isInteger(quantity) ||
        quantity < 1
      ) {
        await connection.rollback();

        return res.status(400).json({
          message: "Invalid product or gifting details.",
        });
      }

      if (giftDetails.error) {
        await connection.rollback();

        return res.status(400).json({
          message: giftDetails.error,
        });
      }

      const { giftAddonPrice } = giftDetails;

      const [products] = await connection.execute(
        `SELECT id, name, price, old_price, image, stock
         FROM products
         WHERE id = ?
         LIMIT 1
         FOR UPDATE`,
        [productId],
      );

      if (products.length === 0) {
        await connection.rollback();

        return res.status(404).json({
          message: `Product with ID ${productId} was not found.`,
        });
      }

      const product = products[0];
      const availableStock = Number(product.stock ?? 0);

      if (availableStock < quantity) {
        await connection.rollback();

        return res.status(400).json({
          message: `Only ${availableStock} units of ${product.name} are available.`,
          productId,
          availableStock,
        });
      }

      const price = Number(product.price);
      const oldPrice = Number(product.old_price ?? product.price);

      if (
        !Number.isFinite(price) ||
        !Number.isFinite(oldPrice) ||
        price < 0 ||
        oldPrice < 0
      ) {
        throw new Error(`Invalid price configuration for product ${productId}`);
      }

      //*RESERVE STOCK
      const [stockResult] = await connection.execute(
        `UPDATE products
         SET stock = stock - ?
         WHERE id = ?
           AND stock >= ?`,
        [quantity, productId, quantity],
      );

      if (stockResult.affectedRows === 0) {
        await connection.rollback();

        return res.status(409).json({
          message: `Stock is no longer available for ${product.name}.`,
        });
      }

      orderSubtotal += (price + giftAddonPrice) * quantity;
      orderSavings += Math.max(0, oldPrice - price) * quantity;

      verifiedItems.push({
        productId,
        name: product.name,
        image: product.image || "",
        price,
        quantity,
        giftAddonPrice,
        color: item.color || "Original",
        recipientName: giftDetails.recipientName,
        giftOccasion: giftDetails.giftOccasion,
        giftMessage: giftDetails.giftMessage,
        greetingCard: giftDetails.greetingCard,
        wrapping: giftDetails.wrapping,
      });
    }

    //*VALIDATE NEWSLETTER COUPON
    let discount = 0;
    let appliedCoupon = null;
    let subscriberId = null;

    if (normalizedCoupon) {
      try {
        const couponResult = await validateNewsletterCoupon(
          connection,
          normalizedCoupon,
          normalizedEmail,
          orderSubtotal,
        );

        discount = couponResult.discount;
        appliedCoupon = couponResult.coupon;
        subscriberId = couponResult.subscriberId;
      } catch (couponError) {
        await connection.rollback();

        return res.status(400).json({
          message: couponError.message,
        });
      }
    }

    const finalTotal = Number(Math.max(0, orderSubtotal - discount).toFixed(2));

    const orderNumber = generateOrderNumber();

    const orderStatus =
      paymentMethod === "cod" ? "Processing" : "Pending Payment";

    //*CREATE ORDER
    const [orderResult] = await connection.execute(
      `INSERT INTO orders (
        user_id,
        order_number,
        full_name,
        email,
        phone,
        address,
        city,
        state,
        pincode,
        delivery_date,
        message,
        subtotal,
        savings,
        total,
        status,
        stock_reserved,
        payment_method,
        coupon_code,
        discount
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        req.user.id,
        orderNumber,
        customer.fullName.trim(),
        normalizedEmail,
        customer.phone.trim(),
        customer.address.trim(),
        customer.city || null,
        customer.state || null,
        customer.pincode || null,
        customer.deliveryDate || null,
        customer.message || "",
        orderSubtotal,
        orderSavings,
        finalTotal,
        orderStatus,
        1,
        paymentMethod,
        appliedCoupon,
        discount,
      ],
    );

    const orderId = orderResult.insertId;

    //*RESERVE COUPON FOR THIS ORDER
    if (subscriberId) {
      const [reservation] = await connection.execute(
        `UPDATE newsletter_subscribers
         SET coupon_reserved_order_id = ?
         WHERE id = ?
           AND coupon_redeemed_at IS NULL
           AND coupon_reserved_order_id IS NULL
           AND coupon_sent_at IS NOT NULL`,
        [orderId, subscriberId],
      );

      if (reservation.affectedRows === 0) {
        throw new Error(
          "This coupon is no longer available. Please try another coupon.",
        );
      }
    }

    //*SAVE ORDER ITEMS
    for (const item of verifiedItems) {
      await connection.execute(
        `INSERT INTO order_items (
          order_id,
          product_id,
          product_name,
          product_image,
          color,
          price,
          quantity,
          recipient_name,
          gift_occasion,
          gift_message,
          greeting_card,
          wrapping,
          gift_addon_price
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          orderId,
          item.productId,
          item.name,
          item.image,
          item.color,
          item.price,
          item.quantity,
          item.recipientName,
          item.giftOccasion,
          item.giftMessage,
          item.greetingCard,
          item.wrapping,
          item.giftAddonPrice,
        ],
      );
    }

    await connection.commit();

    //*CREATE ORDER NOTIFICATIONS
    try {
      //*GET SOCKET.IO INSTANCE
      const io = req.app.get("io");

      console.log("ORDER SOCKET.IO AVAILABLE:", !!io);

      //*NOTIFY CUSTOMER
      await createNotification({
        userId: req.user.id,
        type: "order_placed",
        title: "Order Placed Successfully!",
        message: `Your order ${orderNumber} has been placed successfully.`,
        link: "/orders",
        io,
      });

      //*NOTIFY ALL ADMINS
      await notifyAdmins({
        type: "new_order",
        title: "New Order Received!",
        message: `A new order ${orderNumber} has been received.`,
        link: "/admin",
        io,
      });
    } catch (notificationError) {
      console.error("Order Notification Error:", notificationError.message);
    }

    return res.status(201).json({
      message:
        paymentMethod === "cod"
          ? "Your Cash on Delivery order has been placed successfully!"
          : "Order created successfully. Please complete payment.",
      orderId,
      orderNumber,
      subtotal: orderSubtotal,
      savings: orderSavings,
      couponCode: appliedCoupon,
      discount,
      total: finalTotal,
      status: orderStatus,
      paymentMethod,
    });
  } catch (error) {
    if (connection) {
      await connection.rollback();
    }

    console.error("Create Order Error:", error.message);

    return res.status(500).json({
      message: error.message || "Unable to place order. Please try again.",
    });
  } finally {
    if (connection) {
      connection.release();
    }
  }
};

//*GET ALL ORDERS
const getAllOrders = async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        message: "Please login to continue.",
      });
    }

    let query = "SELECT * FROM orders";
    const params = [];

    if (req.user.role !== "admin") {
      query += " WHERE user_id = ?";
      params.push(req.user.id);
    }

    query += " ORDER BY created_at DESC";

    const [orders] = await db.execute(query, params);

    for (const order of orders) {
      const [items] = await db.execute(
        "SELECT * FROM order_items WHERE order_id = ?",
        [order.id],
      );

      order.items = items;
      const [returns] = await db.execute(
        `SELECT r.id, r.order_id, r.order_item_id,
          r.quantity, r.reason, r.status,
          r.created_at, r.approved_at, r.picked_up_at
   FROM order_returns r
   WHERE r.order_id = ?
   ORDER BY r.created_at DESC`,
        [order.id],
      );

      order.returns = returns;
    }

    return res.status(200).json(orders);
  } catch (error) {
    console.error("Get Orders Error:", error.message);

    return res.status(500).json({
      message: "Unable to fetch orders.",
    });
  }
};

//*GET SINGLE ORDER
const getOrderById = async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        message: "Please login to continue.",
      });
    }

    const orderIdentifier = req.params.id;

    let query = `
      SELECT * FROM orders
      WHERE (id = ? OR order_number = ?)
    `;

    const params = [orderIdentifier, orderIdentifier];

    if (req.user.role !== "admin") {
      query += " AND user_id = ?";
      params.push(req.user.id);
    }

    query += " LIMIT 1";

    const [orders] = await db.execute(query, params);

    if (orders.length === 0) {
      return res.status(404).json({
        message: "Order not found.",
      });
    }

    const order = orders[0];

    const [items] = await db.execute(
      "SELECT * FROM order_items WHERE order_id = ?",
      [order.id],
    );

    order.items = items;
    const [returns] = await db.execute(
      `SELECT r.id, r.order_id, r.order_item_id,
          r.quantity, r.reason, r.status,
          r.created_at, r.approved_at, r.picked_up_at
   FROM order_returns r
   WHERE r.order_id = ?
   ORDER BY r.created_at DESC`,
      [order.id],
    );

    order.returns = returns;

    return res.status(200).json(order);
  } catch (error) {
    console.error("Get Order Error:", error.message);

    return res.status(500).json({
      message: "Unable to fetch order.",
    });
  }
};

//*UPDATE ORDER STATUS
const updateOrderStatus = async (req, res) => {
  let connection;

  try {
    if (!req.user || req.user.role !== "admin") {
      return res.status(403).json({
        message: "Only administrators can update order status.",
      });
    }

    const { status } = req.body || {};
    const { id } = req.params;

    const allowedStatuses = [
      "Pending Payment",
      "Processing",
      "Shipped",
      "Out for Delivery",
      "Cancelled",
    ];
    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        message: "Invalid order status.",
      });
    }

    if (status === "Cancelled") {
      return cancelOrder(req, res);
    }

    connection = await db.getConnection();
    await connection.beginTransaction();

    const [orders] = await connection.execute(
      `SELECT id, user_id, order_number, email, status,
        payment_status, payment_method, coupon_code
       FROM orders
       WHERE id = ? OR order_number = ?
       LIMIT 1
       FOR UPDATE`,
      [id, id],
    );

    if (orders.length === 0) {
      await connection.rollback();

      return res.status(404).json({
        message: "Order not found.",
      });
    }

    const order = orders[0];

    if (order.status === "Cancelled") {
      await connection.rollback();

      return res.status(409).json({
        message: "A cancelled order cannot be reopened.",
      });
    }

    if (
      order.payment_method === "stripe" &&
      order.payment_status !== "paid" &&
      status !== "Pending Payment"
    ) {
      await connection.rollback();

      return res.status(409).json({
        message: "Confirm payment before progressing this order.",
      });
    }

    if (order.payment_status === "paid" && status === "Pending Payment") {
      await connection.rollback();

      return res.status(409).json({
        message: "A paid order cannot return to pending payment.",
      });
    }

    //*GENERATE DELIVERY OTP WHEN ORDER GOES OUT FOR DELIVERY
    if (status === "Out for Delivery") {
      if (order.status === "Out for Delivery") {
        await connection.rollback();

        return res.status(409).json({
          message: "This order is already out for delivery.",
        });
      }

      const otp = generateOtp();
      const otpHash = hashOtp(otp);

      //*INVALIDATE PREVIOUS DELIVERY OTP
      await connection.execute(
        `UPDATE order_otps
     SET verified_at = NOW()
     WHERE order_id = ?
       AND purpose = 'delivery'
       AND return_id IS NULL
       AND verified_at IS NULL`,
        [order.id],
      );

      //*SAVE NEW OTP HASH
      await connection.execute(
        `INSERT INTO order_otps (
      order_id,
      return_id,
      purpose,
      otp_hash,
      expires_at,
      attempts
    )
    VALUES (?, NULL, 'delivery', ?, DATE_ADD(NOW(), INTERVAL 10 MINUTE), 0)`,
        [order.id, otpHash],
      );

      //*SEND OTP EMAIL
      try {
        await sendOtpEmail({
          email: order.email,
          otp,
          orderNumber: order.order_number,
          purpose: "delivery",
        });
      } catch (emailError) {
        await connection.rollback();
        throw emailError;
      }
    }

    await connection.execute("UPDATE orders SET status = ? WHERE id = ?", [
      status,
      order.id,
    ]);

    await connection.commit();

    //*NOTIFY CUSTOMER ABOUT ORDER STATUS
    if (order.status !== status) {
      const notificationDetails = {
        Processing: {
          title: "Your Order Is Confirmed!",
          message: "Your order is now being prepared.",
        },
        Shipped: {
          title: "Your Order Has Been Shipped!",
          message: "Your order is on its way!",
        },
        "Out for Delivery": {
          title: "Your Order Is Out for Delivery!",
          message:
            "Your order is on its way to your doorstep. Please keep your delivery OTP ready.",
        },
      };

      const notification = notificationDetails[status];

      if (notification) {
        try {
          await createNotification({
            userId: order.user_id,
            type: "order_status",
            title: notification.title,
            message: notification.message,
            link: "/orders",
            io: req.app.get("io"),
          });
        } catch (notificationError) {
          console.error(
            "Status Notification Error:",
            notificationError.message,
          );
        }
      }
    }

    return res.status(200).json({
      message: "Order status updated successfully!",
      status,
    });
  } catch (error) {
    if (connection) {
      await connection.rollback();
    }

    console.error("Update Order Status Error:", error.message);

    return res.status(500).json({
      message: "Unable to update order status.",
    });
  } finally {
    if (connection) {
      connection.release();
    }
  }
};
//*VERIFY DELIVERY OTP
const verifyDeliveryOtp = async (req, res) => {
  let connection;

  try {
    if (!req.user || req.user.role !== "admin") {
      return res.status(403).json({
        message: "Only administrators can verify delivery OTP.",
      });
    }

    const { id } = req.params;
    const otp = String(req.body?.otp || "").trim();

    if (!/^\d{6}$/.test(otp)) {
      return res.status(400).json({
        message: "Please enter a valid 6-digit OTP.",
      });
    }

    connection = await db.getConnection();
    await connection.beginTransaction();

    const [orders] = await connection.execute(
      `SELECT id, user_id, order_number, status,
              payment_status, payment_method, coupon_code
       FROM orders
       WHERE id = ? OR order_number = ?
       LIMIT 1
       FOR UPDATE`,
      [id, id],
    );

    if (orders.length === 0) {
      await connection.rollback();

      return res.status(404).json({
        message: "Order not found.",
      });
    }

    const order = orders[0];

    if (order.status !== "Out for Delivery") {
      await connection.rollback();

      return res.status(409).json({
        message: "This order is not out for delivery.",
      });
    }

    const [otpRows] = await connection.execute(
      `SELECT id, otp_hash, expires_at, attempts
       FROM order_otps
       WHERE order_id = ?
         AND purpose = 'delivery'
         AND return_id IS NULL
         AND verified_at IS NULL
       ORDER BY created_at DESC
       LIMIT 1
       FOR UPDATE`,
      [order.id],
    );

    if (otpRows.length === 0) {
      await connection.rollback();

      return res.status(400).json({
        message: "No active delivery OTP found. Please generate a new OTP.",
      });
    }

    const otpRecord = otpRows[0];

    if (Number(otpRecord.attempts) >= 5) {
      await connection.rollback();

      return res.status(429).json({
        message: "Too many incorrect attempts. Please generate a new OTP.",
      });
    }

    if (new Date(otpRecord.expires_at).getTime() <= Date.now()) {
      await connection.rollback();

      return res.status(400).json({
        message: "OTP has expired. Please generate a new OTP.",
      });
    }

    if (!compareOtp(otp, otpRecord.otp_hash)) {
      await connection.execute(
        "UPDATE order_otps SET attempts = attempts + 1 WHERE id = ?",
        [otpRecord.id],
      );

      await connection.commit();

      return res.status(400).json({
        message: "Incorrect OTP. Please try again.",
      });
    }

    //*MARK OTP AS USED
    await connection.execute(
      "UPDATE order_otps SET verified_at = NOW() WHERE id = ?",
      [otpRecord.id],
    );

    //*MARK ORDER AS DELIVERED
    await connection.execute(
      `UPDATE orders
       SET status = 'Delivered',
           delivered_at = NOW()
       WHERE id = ?`,
      [order.id],
    );

    //*REDEEM COD COUPON AFTER VERIFIED DELIVERY
    if (order.payment_method === "cod" && order.coupon_code) {
      const [redemption] = await connection.execute(
        `UPDATE newsletter_subscribers
         SET coupon_redeemed_at = NOW(),
             coupon_reserved_order_id = NULL
         WHERE coupon_code = ?
           AND coupon_reserved_order_id = ?
           AND coupon_redeemed_at IS NULL`,
        [order.coupon_code, order.id],
      );

      if (redemption.affectedRows === 0) {
        console.error(
          `COD coupon redemption could not be confirmed for order ${order.id}.`,
        );
      }
    }

    await connection.commit();

    //*NOTIFY CUSTOMER
    try {
      await createNotification({
        userId: order.user_id,
        type: "order_status",
        title: "Your Order Has Been Delivered!",
        message: "We hope you love your Cozy Stitch order!",
        link: "/orders",
        io: req.app.get("io"),
      });
    } catch (notificationError) {
      console.error("Delivery Notification Error:", notificationError.message);
    }

    return res.status(200).json({
      message: "Delivery verified successfully. Order marked as Delivered!",
      status: "Delivered",
    });
  } catch (error) {
    if (connection) {
      await connection.rollback();
    }

    console.error("Verify Delivery OTP Error:", error.message);

    return res.status(500).json({
      message: "Unable to verify delivery OTP.",
    });
  } finally {
    if (connection) {
      connection.release();
    }
  }
};

//*CUSTOMER: REQUEST PRODUCT RETURN
const requestReturn = async (req, res) => {
  let connection;

  try {
    if (!req.user || !req.user.id) {
      return res.status(401).json({
        message: "Please login to request a return.",
      });
    }

    const { orderId } = req.params;
    const { orderItemId, quantity, reason } = req.body || {};

    const itemId = Number(orderItemId);
    const requestedQuantity = Number(quantity);
    const returnReason = String(reason || "").trim();

    if (
      !Number.isInteger(itemId) ||
      itemId <= 0 ||
      !Number.isInteger(requestedQuantity) ||
      requestedQuantity <= 0 ||
      !returnReason ||
      returnReason.length > 1000
    ) {
      return res.status(400).json({
        message: "Please provide a valid product, quantity, and reason.",
      });
    }

    connection = await db.getConnection();
    await connection.beginTransaction();

    //*Lock the order so simultaneous return requests cannot exceed quantity.
    const [orders] = await connection.execute(
      `SELECT id, user_id, status, delivered_at
       FROM orders
       WHERE id = ? AND user_id = ?
       LIMIT 1
       FOR UPDATE`,
      [orderId, req.user.id],
    );

    if (orders.length === 0) {
      await connection.rollback();
      return res.status(404).json({ message: "Order not found." });
    }

    const order = orders[0];

    if (order.status !== "Delivered" || !order.delivered_at) {
      await connection.rollback();
      return res.status(400).json({
        message: "Only delivered orders can be returned.",
      });
    }

    const [eligibility] = await connection.execute(
      `SELECT id FROM orders
       WHERE id = ?
         AND delivered_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)`,
      [order.id],
    );

    if (eligibility.length === 0) {
      await connection.rollback();
      return res.status(400).json({
        message: "The 7-day return period has expired.",
      });
    }

    const [items] = await connection.execute(
      `SELECT id, quantity
       FROM order_items
       WHERE id = ? AND order_id = ?
       LIMIT 1
       FOR UPDATE`,
      [itemId, order.id],
    );

    if (items.length === 0) {
      await connection.rollback();
      return res.status(404).json({
        message: "Product not found in this order.",
      });
    }

    const [previousReturns] = await connection.execute(
      `SELECT COALESCE(SUM(quantity), 0) AS returned_quantity
       FROM order_returns
       WHERE order_item_id = ?
         AND status <> 'Rejected'`,
      [itemId],
    );

    const remainingQuantity =
      Number(items[0].quantity) - Number(previousReturns[0].returned_quantity);

    if (requestedQuantity > remainingQuantity) {
      await connection.rollback();
      return res.status(400).json({
        message: `You can return only ${remainingQuantity} more unit(s) of this product.`,
      });
    }

    const [result] = await connection.execute(
      `INSERT INTO order_returns (
        order_id, order_item_id, user_id, quantity, reason
      )
      VALUES (?, ?, ?, ?, ?)`,
      [order.id, itemId, req.user.id, requestedQuantity, returnReason],
    );

    await connection.commit();

    return res.status(201).json({
      message: "Your return request has been submitted successfully.",
      returnId: result.insertId,
      status: "Requested",
    });
  } catch (error) {
    if (connection) await connection.rollback();

    console.error("Request Return Error:", error.message);

    return res.status(500).json({
      message: "Unable to submit your return request.",
    });
  } finally {
    if (connection) connection.release();
  }
};

//*ADMIN: APPROVE OR REJECT RETURN
const updateReturnStatus = async (req, res) => {
  let connection;

  try {
    if (!req.user || req.user.role !== "admin") {
      return res.status(403).json({
        message: "Only administrators can update return requests.",
      });
    }

    const { returnId } = req.params;
    const { status } = req.body || {};

    if (!["Approved", "Rejected"].includes(status)) {
      return res.status(400).json({
        message: "Return status must be Approved or Rejected.",
      });
    }

    connection = await db.getConnection();
    await connection.beginTransaction();

    const [returns] = await connection.execute(
      `SELECT r.id, r.order_id, r.status,
              o.order_number, o.email, o.status AS order_status
       FROM order_returns r
       INNER JOIN orders o ON o.id = r.order_id
       WHERE r.id = ?
       LIMIT 1
       FOR UPDATE`,
      [returnId],
    );

    if (returns.length === 0) {
      await connection.rollback();
      return res.status(404).json({
        message: "Return request not found.",
      });
    }

    const returnRequest = returns[0];

    if (returnRequest.status !== "Requested") {
      await connection.rollback();
      return res.status(409).json({
        message: "This return request has already been processed.",
      });
    }

    if (returnRequest.order_status !== "Delivered") {
      await connection.rollback();
      return res.status(409).json({
        message: "The associated order is not delivered.",
      });
    }

    if (status === "Rejected") {
      await connection.execute(
        `UPDATE order_returns
         SET status = 'Rejected'
         WHERE id = ? AND status = 'Requested'`,
        [returnId],
      );

      await connection.commit();

      return res.status(200).json({
        message: "Return request rejected.",
        status: "Rejected",
      });
    }

    //*Generate a pickup OTP after admin approval.
    const otp = generateOtp();
    const otpHash = hashOtp(otp);

    //*Invalidate any previous unused pickup OTP for this return.
    await connection.execute(
      `UPDATE order_otps
       SET verified_at = NOW()
       WHERE return_id = ?
         AND purpose = 'return_pickup'
         AND verified_at IS NULL`,
      [returnId],
    );

    await connection.execute(
      `INSERT INTO order_otps (
        order_id, return_id, purpose, otp_hash, expires_at, attempts
      )
      VALUES (
        ?, ?, 'return_pickup', ?,
        DATE_ADD(NOW(), INTERVAL 10 MINUTE), 0
      )`,
      [returnRequest.order_id, returnId, otpHash],
    );

    await connection.execute(
      `UPDATE order_returns
       SET status = 'Approved',
           approved_at = NOW()
       WHERE id = ? AND status = 'Requested'`,
      [returnId],
    );

    //*Send OTP to the customer's registered order email.
    await sendOtpEmail({
      email: returnRequest.email,
      otp,
      orderNumber: returnRequest.order_number,
      purpose: "return_pickup",
    });

    await connection.commit();

    return res.status(200).json({
      message: "Return approved. Pickup OTP has been emailed to the customer.",
      status: "Approved",
    });
  } catch (error) {
    if (connection) await connection.rollback();

    console.error("Update Return Status Error:", error.message);

    return res.status(500).json({
      message: "Unable to process the return request.",
    });
  } finally {
    if (connection) connection.release();
  }
};

//*ADMIN: VERIFY RETURN PICKUP OTP
const verifyReturnPickupOtp = async (req, res) => {
  let connection;

  try {
    if (!req.user || req.user.role !== "admin") {
      return res.status(403).json({
        message: "Only administrators can verify pickup OTP.",
      });
    }

    const { returnId } = req.params;
    const otp = String(req.body?.otp || "").trim();

    if (!/^\d{6}$/.test(otp)) {
      return res.status(400).json({
        message: "Please enter a valid 6-digit OTP.",
      });
    }

    connection = await db.getConnection();
    await connection.beginTransaction();

    const [returns] = await connection.execute(
      `SELECT id, order_id, status
       FROM order_returns
       WHERE id = ?
       LIMIT 1
       FOR UPDATE`,
      [returnId],
    );

    if (returns.length === 0) {
      await connection.rollback();
      return res.status(404).json({
        message: "Return request not found.",
      });
    }

    if (returns[0].status !== "Approved") {
      await connection.rollback();
      return res.status(409).json({
        message: "Only approved returns can be picked up.",
      });
    }

    const [otpRows] = await connection.execute(
      `SELECT id, otp_hash, expires_at, attempts
       FROM order_otps
       WHERE return_id = ?
         AND order_id = ?
         AND purpose = 'return_pickup'
         AND verified_at IS NULL
       ORDER BY created_at DESC
       LIMIT 1
       FOR UPDATE`,
      [returnId, returns[0].order_id],
    );

    if (otpRows.length === 0) {
      await connection.rollback();
      return res.status(400).json({
        message: "No active pickup OTP found.",
      });
    }

    const otpRecord = otpRows[0];

    if (Number(otpRecord.attempts) >= 5) {
      await connection.rollback();
      return res.status(429).json({
        message: "Too many incorrect attempts. Please generate a new OTP.",
      });
    }

    if (new Date(otpRecord.expires_at).getTime() <= Date.now()) {
      await connection.rollback();
      return res.status(400).json({
        message: "Pickup OTP has expired.",
      });
    }

    if (!compareOtp(otp, otpRecord.otp_hash)) {
      await connection.execute(
        `UPDATE order_otps
         SET attempts = attempts + 1
         WHERE id = ?`,
        [otpRecord.id],
      );

      await connection.commit();

      return res.status(400).json({
        message: "Incorrect OTP. Please try again.",
      });
    }

    await connection.execute(
      `UPDATE order_otps
       SET verified_at = NOW()
       WHERE id = ?`,
      [otpRecord.id],
    );

    await connection.execute(
      `UPDATE order_returns
       SET status = 'Picked Up',
           picked_up_at = NOW()
       WHERE id = ? AND status = 'Approved'`,
      [returnId],
    );

    await connection.commit();

    return res.status(200).json({
      message: "Pickup verified successfully. Return marked as Picked Up.",
      status: "Picked Up",
    });
  } catch (error) {
    if (connection) await connection.rollback();

    console.error("Verify Pickup OTP Error:", error.message);

    return res.status(500).json({
      message: "Unable to verify pickup OTP.",
    });
  } finally {
    if (connection) connection.release();
  }
};

//*CANCEL ORDER
const cancelOrder = async (req, res) => {
  let connection;

  try {
    if (!req.user || !req.user.id) {
      return res.status(401).json({
        message: "Please login to cancel an order.",
      });
    }

    const { id } = req.params;

    connection = await db.getConnection();
    await connection.beginTransaction();

    const [orders] = await connection.execute(
      `SELECT id, user_id, status, payment_status,
              stripe_checkout_session_id, stock_reserved, coupon_code
       FROM orders
       WHERE (id = ? OR order_number = ?)
         AND (? = 'admin' OR user_id = ?)
       LIMIT 1
       FOR UPDATE`,
      [id, id, req.user.role, req.user.id],
    );

    if (orders.length === 0) {
      await connection.rollback();

      return res.status(404).json({
        message: "Order not found.",
      });
    }

    const order = orders[0];

    const canCancel =
      ["Pending Payment", "Processing"].includes(order.status) &&
      order.payment_status !== "paid";

    if (!canCancel) {
      await connection.rollback();

      return res.status(400).json({
        message: "This order cannot be cancelled.",
      });
    }

    //*EXPIRE EXISTING STRIPE SESSION
    if (order.stripe_checkout_session_id) {
      if (!process.env.STRIPE_SECRET_KEY) {
        throw new Error("Stripe secret key is not configured.");
      }

      const stripe = require("stripe")(process.env.STRIPE_SECRET_KEY);

      const session = await stripe.checkout.sessions.retrieve(
        order.stripe_checkout_session_id,
      );

      if (session.status === "complete") {
        await connection.rollback();

        return res.status(409).json({
          message:
            "Payment is being completed. Please refresh your order history.",
        });
      }

      if (session.status === "open") {
        await stripe.checkout.sessions.expire(session.id);
      }
    }

    //*RESTORE RESERVED STOCK
    if (Number(order.stock_reserved) === 1) {
      const [orderItems] = await connection.execute(
        `SELECT product_id, quantity
         FROM order_items
         WHERE order_id = ?`,
        [order.id],
      );

      for (const item of orderItems) {
        if (item.product_id) {
          await connection.execute(
            `UPDATE products
             SET stock = COALESCE(stock, 0) + ?
             WHERE id = ?`,
            [item.quantity, item.product_id],
          );
        }
      }
    }

    const [result] = await connection.execute(
      `UPDATE orders
       SET status = 'Cancelled',
           stock_reserved = 0
       WHERE id = ?
         AND (? = 'admin' OR user_id = ?)
         AND status IN ('Pending Payment', 'Processing')
         AND COALESCE(payment_status, 'unpaid') <> 'paid'`,
      [order.id, req.user.role, req.user.id],
    );

    if (result.affectedRows === 0) {
      await connection.rollback();

      return res.status(409).json({
        message: "This order can no longer be cancelled.",
      });
    }

    //*RELEASE RESERVED NEWSLETTER COUPON
    if (order.coupon_code) {
      await connection.execute(
        `UPDATE newsletter_subscribers
         SET coupon_reserved_order_id = NULL
         WHERE coupon_code = ?
           AND coupon_reserved_order_id = ?
           AND coupon_redeemed_at IS NULL`,
        [order.coupon_code, order.id],
      );
    }

    await connection.commit();

    //*NOTIFY CUSTOMER AND ADMIN
    try {
      const io = req.app.get("io");

      await createNotification({
        userId: order.user_id,
        type: "order_cancelled",
        title: "Order Cancelled",
        message: `Your order ${id} has been cancelled successfully.`,
        link: "/orders",
        io,
      });

      await notifyAdmins({
        type: "order_cancelled",
        title: "Order Cancelled",
        message: `Order ${id} has been cancelled.`,
        link: "/admin",
        io,
      });
    } catch (notificationError) {
      console.error(
        "Cancellation Notification Error:",
        notificationError.message,
      );
    }

    return res.status(200).json({
      message: "Your order has been cancelled successfully.",
      status: "Cancelled",
    });
  } catch (error) {
    if (connection) {
      await connection.rollback();
    }

    console.error("Cancel Order Error:", error.message);

    return res.status(500).json({
      message: "Unable to cancel your order. Please try again.",
    });
  } finally {
    if (connection) {
      connection.release();
    }
  }
};

//*VALIDATE NEWSLETTER COUPON BEFORE CHECKOUT
const validateCoupon = async (req, res) => {
  try {
    const { couponCode, email, subtotal } = req.body || {};

    const normalizedCoupon = String(couponCode || "")
      .trim()
      .toUpperCase();

    const normalizedEmail = String(email || "")
      .trim()
      .toLowerCase();

    if (!normalizedCoupon || !normalizedEmail) {
      return res.status(400).json({
        valid: false,
        message: "Please enter your coupon code and email address.",
      });
    }

    if (Number(subtotal) < 499) {
      return res.status(400).json({
        valid: false,
        message: "Your order must be at least ₹499 to use this coupon.",
      });
    }

    const [coupons] = await db.execute(
      `SELECT coupon_code, email, coupon_sent_at,
              coupon_redeemed_at, coupon_reserved_order_id
       FROM newsletter_subscribers
       WHERE coupon_code = ?
         AND email = ?
       LIMIT 1`,
      [normalizedCoupon, normalizedEmail],
    );

    if (coupons.length === 0 || !coupons[0].coupon_sent_at) {
      return res.status(400).json({
        valid: false,
        message: "Invalid coupon or email address.",
      });
    }

    const coupon = coupons[0];

    if (coupon.coupon_redeemed_at) {
      return res.status(400).json({
        valid: false,
        message: "This coupon has already been used.",
      });
    }

    if (coupon.coupon_reserved_order_id) {
      return res.status(400).json({
        valid: false,
        message: "This coupon is already reserved for another order.",
      });
    }

    const orderSubtotal = Number(subtotal);
    const discount = Number(Math.min(orderSubtotal * 0.1, 300).toFixed(2));

    return res.status(200).json({
      valid: true,
      couponCode: coupon.coupon_code,
      discount,
      total: Number((orderSubtotal - discount).toFixed(2)),
      message: "Coupon applied successfully!",
    });
  } catch (error) {
    console.error("Validate Coupon Error:", error.message);

    return res.status(500).json({
      valid: false,
      message: "Unable to validate coupon. Please try again.",
    });
  }
};

//*EXPORT CONTROLLERS
module.exports = {
  createOrder,
  getAllOrders,
  getOrderById,
  updateOrderStatus,
  verifyDeliveryOtp,
  requestReturn,
  updateReturnStatus,
  verifyReturnPickupOtp,
  cancelOrder,
  validateCoupon,
};
