const express = require("express");
const router = express.Router();

const {
  createOrder,
  getAllOrders,
  getOrderById,
  updateOrderStatus,
  cancelOrder,
} = require("../controllers/orderController");

const authMiddleware = require("../middlewares/authMiddleware");


// ADMIN AUTHORIZATION
const adminMiddleware = (req, res, next) => {
  if (!req.user || req.user.role !== "admin") {
    return res.status(403).json({
      message: "Access denied. Admin permission required.",
    });
  }

  next();
};

// ALL ORDER ROUTES REQUIRE LOGIN
router.use(authMiddleware);

// CUSTOMER + ADMIN ROUTES
router.post("/", createOrder);
router.get("/", getAllOrders);
router.get("/:id", getOrderById);

// CUSTOMER: CANCEL OWN ORDER
router.patch("/:id/cancel", cancelOrder);

// ADMIN ONLY
router.patch("/:id/status", adminMiddleware, updateOrderStatus);

module.exports = router;
