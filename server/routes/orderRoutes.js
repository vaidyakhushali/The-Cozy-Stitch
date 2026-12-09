const express = require("express");
const router = express.Router();

const {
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
} = require("../controllers/orderController");

const authMiddleware = require("../middlewares/authMiddleware");

//*ADMIN AUTHORIZATION
const adminMiddleware = (req, res, next) => {
  if (!req.user || req.user.role !== "admin") {
    return res.status(403).json({
      message: "Access denied. Admin permission required.",
    });
  }

  next();
};

//*ALL ORDER ROUTES REQUIRE LOGIN
router.use(authMiddleware);

//*CUSTOMER + ADMIN ROUTES
router.post("/", createOrder);
router.post("/validate-coupon", validateCoupon);

router.get("/", getAllOrders);
router.get("/:id", getOrderById);

//*CUSTOMER: CANCEL OWN ORDER
router.patch("/:id/cancel", cancelOrder);

//*CUSTOMER: REQUEST RETURN
router.post("/:orderId/returns", requestReturn);

//*ADMIN: UPDATE ORDER STATUS
router.patch("/:id/status", adminMiddleware, updateOrderStatus);

//*ADMIN: VERIFY DELIVERY OTP
router.post("/:id/verify-delivery-otp", adminMiddleware, verifyDeliveryOtp);

//*ADMIN: APPROVE OR REJECT RETURN
router.patch("/returns/:returnId/status", adminMiddleware, updateReturnStatus);

//*ADMIN: VERIFY RETURN PICKUP OTP
router.post(
  "/returns/:returnId/verify-otp",
  adminMiddleware,
  verifyReturnPickupOtp,
);

module.exports = router;
