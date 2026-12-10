const express = require("express");
const router = express.Router();

const {
  getProducts,
  getProductById,
  addProduct,
  updateProduct,
  updateProductStock,
  deleteProduct,
} = require("../controllers/productController");

const authMiddleware = require("../middlewares/authMiddleware");
const uploadProductImage = require("../middlewares/uploadMiddleware");

//*ADMIN-ONLY MIDDLEWARE
const adminMiddleware = (req, res, next) => {
  if (!req.user || req.user.role !== "admin") {
    return res.status(403).json({
      message: "Access denied. Admin permission required.",
    });
  }

  next();
};

//*PUBLIC ROUTES
router.get("/", getProducts);
router.get("/:id", getProductById);

//*PROTECTED ADMIN ROUTES
router.post(
  "/",
  authMiddleware,
  adminMiddleware,
  uploadProductImage,
  addProduct,
);

router.put(
  "/:id",
  authMiddleware,
  adminMiddleware,
  uploadProductImage,
  updateProduct,
);

router.patch(
  "/:id/stock",
  authMiddleware,
  adminMiddleware,
  updateProductStock,
);

router.delete("/:id", authMiddleware, adminMiddleware, deleteProduct);

module.exports = router;
