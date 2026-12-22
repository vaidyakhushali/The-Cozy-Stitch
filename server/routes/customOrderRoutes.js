const express = require("express");
const router = express.Router();

const {
  createCustomOrder,
  getMyCustomOrders,
  getAllCustomOrders,
  updateCustomOrderStatus,
} = require("../controllers/customOrderController");

const authMiddleware = require("../middlewares/authMiddleware");
const uploadCustomOrderImage = require("../middlewares/customOrderUploadMiddleware");

//*ADMIN-ONLY MIDDLEWARE
const adminMiddleware = (req, res, next) => {
  if (!req.user || req.user.role !== "admin") {
    return res.status(403).json({
      message: "Access denied. Admin permission required.",
    });
  }

  next();
};

//*PUBLIC: SUBMIT CUSTOM ORDER
router.post(
  "/",
  (req, res, next) => {
    //*Allow guest submissions and optionally authenticate logged-in users.
    const authHeader = req.headers.authorization;

    if (authHeader) {
      return authMiddleware(req, res, next);
    }

    next();
  },
  uploadCustomOrderImage,
  createCustomOrder,
);

//*CUSTOMER: GET OWN CUSTOM ORDERS
router.get("/my-orders", authMiddleware, getMyCustomOrders);

//*ADMIN: GET ALL CUSTOM ORDERS
router.get("/", authMiddleware, adminMiddleware, getAllCustomOrders);

//*ADMIN: UPDATE CUSTOM ORDER
router.patch("/:id", authMiddleware, adminMiddleware, updateCustomOrderStatus);

module.exports = router;
