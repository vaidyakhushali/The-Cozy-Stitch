const express = require("express");
const router = express.Router();

const authMiddleware = require("../middlewares/authMiddleware");

const {
    getWishlist,
    addToWishlist,
    removeFromWishlist
} = require("../controllers/wishlistController");

//* ALL WISHLIST ROUTES REQUIRE LOGIN

router.get("/", authMiddleware, getWishlist);

router.post("/", authMiddleware, addToWishlist);

router.delete("/:productId", authMiddleware, removeFromWishlist);

module.exports = router;
