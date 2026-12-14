const { db } = require("../config/db");

const getValidProductId = (id) => {
  const productId = Number(id);

  if (!Number.isInteger(productId) || productId <= 0) {
    return null;
  }

  return productId;
};

//**==========================================
//**GET CUSTOMER WISHLIST
//**==========================================

exports.getWishlist = async (req, res) => {
  try {
    const [items] = await db.execute(
      `SELECT
                w.id AS wishlist_id,
                w.created_at AS saved_at,
                p.id,
                p.name,
                p.category,
                p.price,  
                p.old_price,
                p.image,
                p.tag,
                p.description,
                p.stock,
                CASE
                    WHEN COALESCE(p.stock, 0) > 0 THEN 1
                    ELSE 0
                END AS is_available
             FROM wishlists w
             INNER JOIN products p ON w.product_id = p.id
             WHERE w.user_id = ?
             ORDER BY w.created_at DESC`,
      [req.user.id],
    );

    return res.status(200).json(items);
  } catch (error) {
    console.error("Get Wishlist Error:", error.message);

    return res.status(500).json({
      message: "Unable to fetch wishlist.",
    });
  }
};

//**==========================================
//**ADD PRODUCT TO WISHLIST
//**==========================================

exports.addToWishlist = async (req, res) => {
  try {
    const productId = getValidProductId(req.body?.productId);

    if (!productId) {
      return res.status(400).json({
        message: "Please provide a valid product ID.",
      });
    }

    const [products] = await db.execute(
      "SELECT id FROM products WHERE id = ? LIMIT 1",
      [productId],
    );

    if (products.length === 0) {
      return res.status(404).json({
        message: "Product not found.",
      });
    }

    //* INSERT IGNORE PREVENTS DUPLICATE WISHLIST ITEMS
    const [result] = await db.execute(
      `INSERT IGNORE INTO wishlists (user_id, product_id)
             VALUES (?, ?)`,
      [req.user.id, productId],
    );

    return res.status(result.affectedRows === 1 ? 201 : 200).json({
      message:
        result.affectedRows === 1
          ? "Product added to wishlist."
          : "Product is already in your wishlist.",
    });
  } catch (error) {
    console.error("Add Wishlist Error:", error.message);

    return res.status(500).json({
      message: "Unable to add product to wishlist.",
    });
  }
};

//**==========================================
//**REMOVE PRODUCT FROM WISHLIST
//**==========================================

exports.removeFromWishlist = async (req, res) => {
  try {
    const productId = getValidProductId(req.params.productId);

    if (!productId) {
      return res.status(400).json({
        message: "Invalid product ID.",
      });
    }

    const [result] = await db.execute(
      `DELETE FROM wishlists
             WHERE user_id = ? AND product_id = ?`,
      [req.user.id, productId],
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        message: "Product was not found in your wishlist.",
      });
    }

    return res.status(200).json({
      message: "Product removed from wishlist.",
    });
  } catch (error) {
    console.error("Remove Wishlist Error:", error.message);

    return res.status(500).json({
      message: "Unable to remove product from wishlist.",
    });
  }
};
