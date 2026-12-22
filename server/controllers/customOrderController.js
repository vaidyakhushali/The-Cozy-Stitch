const { db } = require("../config/db");
const fs = require("fs");
const path = require("path");

//*ALLOWED PRODUCT TYPES
const allowedProductTypes = [
  "Bouquet",
  "Bag",
  "Plushie",
  "Keychain",
  "Home Decor",
  "Accessories",
];

//*CREATE CUSTOM ORDER REQUEST
const createCustomOrder = async (req, res) => {
  try {
    const {
      full_name,
      email,
      whatsapp_number,
      product_type,
      customization_details,
      preferred_yarn_color,
      quantity,
      budget,
      required_delivery_date,
    } = req.body;

    //*VALIDATION
    if (
      !full_name?.trim() ||
      !email?.trim() ||
      !whatsapp_number?.trim() ||
      !product_type ||
      !customization_details?.trim()
    ) {
      return res.status(400).json({
        message: "Please fill in all required fields.",
      });
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      return res.status(400).json({
        message: "Please enter a valid email address.",
      });
    }

    if (!allowedProductTypes.includes(product_type)) {
      return res.status(400).json({
        message: "Invalid product type.",
      });
    }

    const orderQuantity = Number(quantity || 1);
    const orderBudget =
      budget === undefined || budget === "" ? null : Number(budget);

    if (
      !Number.isInteger(orderQuantity) ||
      orderQuantity < 1 ||
      orderQuantity > 100
    ) {
      return res.status(400).json({
        message: "Quantity must be between 1 and 100.",
      });
    }

    if (
      orderBudget !== null &&
      (!Number.isFinite(orderBudget) || orderBudget < 0)
    ) {
      return res.status(400).json({
        message: "Please enter a valid budget.",
      });
    }

    if (
      required_delivery_date &&
      !/^\d{4}-\d{2}-\d{2}$/.test(required_delivery_date)
    ) {
      return res.status(400).json({
        message: "Please enter a valid delivery date.",
      });
    }

    const userId = req.user?.id || null;

    const referenceImage = req.file
      ? `/uploads/custom-orders/${req.file.filename}`
      : null;

    const [result] = await db.execute(
      `INSERT INTO custom_orders (
        user_id,
        full_name,
        email,
        whatsapp_number,
        product_type,
        customization_details,
        preferred_yarn_color,
        quantity,
        budget,
        required_delivery_date,
        reference_image
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        userId,
        full_name.trim(),
        email.trim().toLowerCase(),
        whatsapp_number.trim(),
        product_type,
        customization_details.trim(),
        preferred_yarn_color?.trim() || null,
        orderQuantity,
        orderBudget,
        required_delivery_date || null,
        referenceImage,
      ],
    );

    //*NOTIFY CONNECTED ADMINS IF YOUR ADMIN CLIENT JOINS THIS ROOM
    const io = req.app.get("io");

    if (io) {
      io.emit("newCustomOrder", {
        id: result.insertId,
        full_name: full_name.trim(),
        product_type,
        status: "Pending",
      });
    }

    return res.status(201).json({
      message: "Your custom order request has been submitted successfully!",
      orderId: result.insertId,
      referenceImage,
    });
  } catch (error) {
    console.error("Create Custom Order Error:", error);

    if (req.file) {
      fs.unlink(
        path.join(
          __dirname,
          "..",
          "uploads",
          "custom-orders",
          req.file.filename,
        ),
        () => {},
      );
    }

    return res.status(500).json({
      message: "Unable to submit your custom order. Please try again.",
    });
  }
};

//*GET LOGGED-IN CUSTOMER'S REQUESTS
const getMyCustomOrders = async (req, res) => {
  try {
    const [orders] = await db.execute(
      `SELECT * FROM custom_orders
       WHERE user_id = ?
       ORDER BY created_at DESC`,
      [req.user.id],
    );

    return res.status(200).json(orders);
  } catch (error) {
    console.error("Get My Custom Orders Error:", error);

    return res.status(500).json({
      message: "Unable to fetch your custom orders.",
    });
  }
};

//*ADMIN: GET ALL CUSTOM ORDERS
const getAllCustomOrders = async (req, res) => {
  try {
    const [orders] = await db.execute(
      `SELECT * FROM custom_orders
       ORDER BY created_at DESC`,
    );

    return res.status(200).json(orders);
  } catch (error) {
    console.error("Get All Custom Orders Error:", error);

    return res.status(500).json({
      message: "Unable to fetch custom orders.",
    });
  }
};

//*ADMIN: UPDATE CUSTOM ORDER STATUS
const updateCustomOrderStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, admin_notes } = req.body;

    const allowedStatuses = [
      "Pending",
      "Accepted",
      "Rejected",
      "In Progress",
      "Completed",
      "Cancelled",
    ];

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        message: "Invalid custom order status.",
      });
    }

    const [result] = await db.execute(
      `UPDATE custom_orders
       SET status = ?, admin_notes = ?
       WHERE id = ?`,
      [status, admin_notes?.trim() || null, id],
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        message: "Custom order not found.",
      });
    }

    return res.status(200).json({
      message: "Custom order updated successfully.",
    });
  } catch (error) {
    console.error("Update Custom Order Error:", error);

    return res.status(500).json({
      message: "Unable to update custom order.",
    });
  }
};

module.exports = {
  createCustomOrder,
  getMyCustomOrders,
  getAllCustomOrders,
  updateCustomOrderStatus,
};
