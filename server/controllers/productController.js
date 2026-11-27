
const { db } = require("../config/db");

// VALIDATE PRODUCT ID
const getValidId = (id) => {
    const productId = Number(id);

    if (!Number.isInteger(productId) || productId <= 0) {
        return null;
    }

    return productId;
};

// VALIDATE PRODUCT DATA
const validateProduct = (data) => {
    const {
        name,
        price,
        old_price,
        stock
    } = data;

    if (typeof name !== "string" || !name.trim()) {
        return "Product name is required.";
    }

    if (name.trim().length > 255) {
        return "Product name is too long.";
    }

    if (
        price === undefined ||
        price === null ||
        price === "" ||
        !Number.isFinite(Number(price)) ||
        Number(price) < 0
    ) {
        return "Please enter a valid product price.";
    }

    if (
        old_price !== undefined &&
        old_price !== null &&
        old_price !== "" &&
        (!Number.isFinite(Number(old_price)) || Number(old_price) < 0)
    ) {
        return "Please enter a valid old price.";
    }

    if (
        stock !== undefined &&
        (!Number.isInteger(Number(stock)) || Number(stock) < 0)
    ) {
        return "Stock must be a non-negative whole number.";
    }

    return null;
};


// GET ALL PRODUCTS
exports.getProducts = async (req, res) => {
    try {
        const [products] = await db.query(
            "SELECT * FROM products ORDER BY id DESC"
        );

        return res.status(200).json(products);

    } catch (error) {
        console.error("Get Products Error:", error.message);

        return res.status(500).json({
            message: "Failed to fetch products."
        });
    }
};


// GET SINGLE PRODUCT
exports.getProductById = async (req, res) => {
    try {
        const productId = getValidId(req.params.id);

        if (!productId) {
            return res.status(400).json({
                message: "Invalid product ID."
            });
        }

        const [products] = await db.query(
            "SELECT * FROM products WHERE id = ? LIMIT 1",
            [productId]
        );

        if (products.length === 0) {
            return res.status(404).json({
                message: "Product not found."
            });
        }

        return res.status(200).json(products[0]);

    } catch (error) {
        console.error("Get Product Error:", error.message);

        return res.status(500).json({
            message: "Failed to fetch product."
        });
    }
};


// ADD PRODUCT
exports.addProduct = async (req, res) => {
    try {
        const {
            name,
            category,
            price,
            old_price,
            image,
            tag,
            description,
            stock
        } = req.body || {};

        const validationError = validateProduct(req.body || {});

        if (validationError) {
            return res.status(400).json({
                message: validationError
            });
        }

        const [result] = await db.query(
            `INSERT INTO products
            (name, category, price, old_price, image, tag, description, stock)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                name.trim(),
                category || null,
                Number(price),
                old_price === undefined || old_price === null || old_price === ""
                    ? null
                    : Number(old_price),
                image || null,
                tag || null,
                description || null,
                stock === undefined ? 0 : Number(stock)
            ]
        );

        return res.status(201).json({
            message: "Product added successfully.",
            productId: result.insertId
        });

    } catch (error) {
        console.error("Add Product Error:", error.message);

        return res.status(500).json({
            message: "Failed to add product."
        });
    }
};


// UPDATE PRODUCT
exports.updateProduct = async (req, res) => {
    try {
        const productId = getValidId(req.params.id);

        if (!productId) {
            return res.status(400).json({
                message: "Invalid product ID."
            });
        }

        const {
            name,
            category,
            price,
            old_price,
            image,
            tag,
            description,
            stock
        } = req.body || {};

        const validationError = validateProduct(req.body || {});

        if (validationError) {
            return res.status(400).json({
                message: validationError
            });
        }

        // CHECK IF PRODUCT EXISTS
        const [existingProducts] = await db.query(
            "SELECT id FROM products WHERE id = ? LIMIT 1",
            [productId]
        );

        if (existingProducts.length === 0) {
            return res.status(404).json({
                message: "Product not found."
            });
        }

        // UPDATE PRODUCT
        await db.query(
            `UPDATE products SET
                name = ?,
                category = ?,
                price = ?,
                old_price = ?,
                image = ?,
                tag = ?,
                description = ?,
                stock = ?
            WHERE id = ?`,
            [
                name.trim(),
                category || null,
                Number(price),
                old_price === undefined || old_price === null || old_price === ""
                    ? null
                    : Number(old_price),
                image || null,
                tag || null,
                description || null,
                stock === undefined ? 0 : Number(stock),
                productId
            ]
        );

        return res.status(200).json({
            message: "Product updated successfully."
        });

    } catch (error) {
        console.error("Update Product Error:", error.message);

        return res.status(500).json({
            message: "Failed to update product."
        });
    }
};


// DELETE PRODUCT
exports.deleteProduct = async (req, res) => {
    try {
        const productId = getValidId(req.params.id);

        if (!productId) {
            return res.status(400).json({
                message: "Invalid product ID."
            });
        }

        const [result] = await db.query(
            "DELETE FROM products WHERE id = ?",
            [productId]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: "Product not found."
            });
        }

        return res.status(200).json({
            message: "Product deleted successfully."
        });

    } catch (error) {
        console.error("Delete Product Error:", error.message);

        return res.status(500).json({
            message: "Failed to delete product."
        });
    }
};
