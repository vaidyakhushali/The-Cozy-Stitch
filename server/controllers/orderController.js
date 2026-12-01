const { db } = require("../config/db");
const crypto = require("crypto");

// GENERATE ORDER NUMBER ON SERVER
const generateOrderNumber = () => {
  return `CS${Date.now()}${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
};

// VALIDATE CUSTOMER DETAILS
const validateCustomer = (customer) => {
  if (!customer || typeof customer !== "object") {
    return false;
  }

  const requiredFields = ["fullName", "email", "phone", "address"];

  for (const field of requiredFields) {
    if (typeof customer[field] !== "string" || !customer[field].trim()) {
      return false;
    }
  }

  return true;
};

// ==========================================
// PLACE A NEW ORDER
// ==========================================



const createOrder = async (req, res) => {
  let connection;

  try {
    const { customer, items, paymentMethod } = req.body || {};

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

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(customer.email.trim())) {
      return res.status(400).json({
        message: "Please enter a valid email address.",
      });
    }

    if (!Array.isArray(items) || items.length === 0 || items.length > 50) {
      return res.status(400).json({
        message: "Please provide valid order items.",
      });
    }

    connection = await db.getConnection();
    await connection.beginTransaction();

    let orderSubtotal = 0;
    let orderSavings = 0;

    const verifiedItems = [];

    for (const item of items) {
      const productId = Number(item.id);
      const quantity = Number(item.quantity ?? 1);
      const giftAddonPrice = Number(item.giftAddonPrice ?? 0);

      if (
        !Number.isInteger(productId) ||
        productId <= 0 ||
        !Number.isInteger(quantity) ||
        quantity < 1 ||
        !Number.isFinite(giftAddonPrice) ||
        giftAddonPrice < 0
      ) {
        await connection.rollback();

        return res.status(400).json({
          message: "Invalid product or gifting details.",
        });
      }

      const [products] = await connection.execute(
        `SELECT id, name, price, old_price, image, stock
         FROM products
         WHERE id = ?
         LIMIT 1
         FOR UPDATE`,
        [productId]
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

      // RESERVE STOCK
      const [stockResult] = await connection.execute(
        `UPDATE products
         SET stock = stock - ?
         WHERE id = ?
           AND stock >= ?`,
        [quantity, productId, quantity]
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
        recipientName: item.recipientName || null,
        giftOccasion: item.giftOccasion || null,
        giftMessage: item.giftMessage || null,
        greetingCard: item.greetingCard || null,
        wrapping: item.wrapping || null,
      });
    }

    const orderNumber = generateOrderNumber();

    // SELECT ORDER STATUS BASED ON PAYMENT METHOD
    const orderStatus =
      paymentMethod === "cod" ? "Processing" : "Pending Payment";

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
        payment_method
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        req.user.id,
        orderNumber,
        customer.fullName.trim(),
        customer.email.trim().toLowerCase(),
        customer.phone.trim(),
        customer.address.trim(),
        customer.city || null,
        customer.state || null,
        customer.pincode || null,
        customer.deliveryDate || null,
        customer.message || "",
        orderSubtotal,
        orderSavings,
        orderSubtotal,
        orderStatus,
        1,
        paymentMethod,
      ]
    );

    const orderId = orderResult.insertId;

    // SAVE ORDER ITEMS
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
        ]
      );
    }

    await connection.commit();

    return res.status(201).json({
      message:
        paymentMethod === "cod"
          ? "Your Cash on Delivery order has been placed successfully!"
          : "Order created successfully. Please complete payment.",
      orderId,
      orderNumber,
      subtotal: orderSubtotal,
      savings: orderSavings,
      total: orderSubtotal,
      status: orderStatus,
      paymentMethod,
    });

  } catch (error) {
    if (connection) {
      await connection.rollback();
    }

    console.error("Create Order Error:", error.message);

    return res.status(500).json({
      message: "Unable to place order. Please try again.",
    });

  } finally {
    if (connection) {
      connection.release();
    }
  }
};



// ==========================================
// GET ALL ORDERS
// ADMIN: ALL ORDERS
// CUSTOMER: OWN ORDERS ONLY
// ==========================================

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
    }

    return res.status(200).json(orders);
  } catch (error) {
    console.error("Get Orders Error:", error.message);

    return res.status(500).json({
      message: "Unable to fetch orders.",
    });
  }
};

// ==========================================
// GET SINGLE ORDER
// ADMIN: ANY ORDER
// CUSTOMER: OWN ORDER ONLY
// ==========================================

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

    return res.status(200).json(order);
  } catch (error) {
    console.error("Get Order Error:", error.message);

    return res.status(500).json({
      message: "Unable to fetch order.",
    });
  }
};

// ==========================================
// UPDATE ORDER STATUS
// ADMIN ONLY
// ==========================================

const updateOrderStatus = async (req, res) => {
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
      "Delivered",
      "Cancelled",
    ];

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        message: "Invalid order status.",
      });
    }

    // CHECK ORDER EXISTS
    const [orders] = await db.execute(
      "SELECT id FROM orders WHERE id = ? OR order_number = ? LIMIT 1",
      [id, id],
    );

    if (orders.length === 0) {
      return res.status(404).json({
        message: "Order not found.",
      });
    }

    // UPDATE STATUS
    await db.execute("UPDATE orders SET status = ? WHERE id = ?", [
      status,
      orders[0].id,
    ]);

    return res.status(200).json({
      message: "Order status updated successfully!",
      status,
    });
  } catch (error) {
    console.error("Update Order Status Error:", error.message);

    return res.status(500).json({
      message: "Unable to update order status.",
    });
  }
};

// ==========================================
// CANCEL CUSTOMER ORDER
// CUSTOMER CAN CANCEL THEIR OWN UNPAID ORDER
// ==========================================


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
              stripe_checkout_session_id, stock_reserved
       FROM orders
       WHERE (id = ? OR order_number = ?)
         AND user_id = ?
       LIMIT 1
       FOR UPDATE`,
      [id, id, req.user.id],
    );

    if (orders.length === 0) {
      await connection.rollback();

      return res.status(404).json({
        message: "Order not found.",
      });
    }

    const order = orders[0];

    if (
      order.status !== "Pending Payment" ||
      order.payment_status === "paid"
    ) {
      await connection.rollback();

      return res.status(400).json({
        message:
          "This order cannot be cancelled. Paid or processing orders require separate refund handling.",
      });
    }

    // EXPIRE EXISTING STRIPE SESSION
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

    // RESTORE STOCK ONLY IF IT WAS RESERVED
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

    // CANCEL ORDER AND CLEAR RESERVATION FLAG
    const [result] = await connection.execute(
      `UPDATE orders
       SET status = 'Cancelled',
           stock_reserved = 0
       WHERE id = ?
         AND user_id = ?
         AND status = 'Pending Payment'
         AND COALESCE(payment_status, 'unpaid') <> 'paid'`,
      [order.id, req.user.id],
    );

    if (result.affectedRows === 0) {
      await connection.rollback();

      return res.status(409).json({
        message: "This order can no longer be cancelled.",
      });
    }

    await connection.commit();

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


// ==========================================
// EXPORT CONTROLLERS
// ==========================================

module.exports = {
  createOrder,
  getAllOrders,
  getOrderById,
  updateOrderStatus,
  cancelOrder,
};
