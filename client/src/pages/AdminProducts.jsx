
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft,
  Plus,
  Trash2,
  Package,
  X,
  Pencil,
  Save,
  Heart,
} from "lucide-react";
import "../styles/AdminProducts.css";

const API_URL = "http://localhost:5000/api";

const emptyForm = {
  name: "",
  category: "",
  price: "",
  old_price: "",
  image: "",
  tag: "",
  description: "",
  stock: "",
};

function AdminProducts() {
  const [products, setProducts] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState(emptyForm);

  const getToken = () => localStorage.getItem("token");

  const loadProducts = useCallback(async () => {
    try {
      const response = await fetch(`${API_URL}/products`);

      if (!response.ok) {
        throw new Error("Failed to fetch products.");
      }

      const data = await response.json();
      return Array.isArray(data) ? data : [];
    } catch (error) {
      console.error("Product loading error:", error);
      alert("Unable to load products. Check your backend server.");
      return [];
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    const initializeProducts = async () => {
      try {
        const data = await loadProducts();

        if (!cancelled) {
          setProducts(data);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    initializeProducts();

    return () => {
      cancelled = true;
    };
  }, [loadProducts]);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const openAddForm = () => {
    setEditingId(null);
    setFormData(emptyForm);
    setShowForm(true);

    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleEdit = (product) => {
    setEditingId(product.id);

    setFormData({
      name: product.name || "",
      category: product.category || "",
      price: product.price ?? "",
      old_price: product.old_price ?? "",
      image: product.image || "",
      tag: product.tag || "",
      description: product.description || "",
      stock: product.stock ?? 0,
    });

    setShowForm(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const closeForm = () => {
    setShowForm(false);
    setEditingId(null);
    setFormData(emptyForm);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const token = getToken();

    if (!token) {
      alert("Please log in again as an administrator.");
      return;
    }

    setSaving(true);

    const productData = {
      ...formData,
      price: Number(formData.price),
      old_price: formData.old_price
        ? Number(formData.old_price)
        : null,
      stock: Number(formData.stock),
    };

    try {
      const response = await fetch(
        editingId
          ? `${API_URL}/products/${editingId}`
          : `${API_URL}/products`,
        {
          method: editingId ? "PUT" : "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(productData),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to save product.");
      }

      alert(
        editingId
          ? "Creation updated successfully!"
          : "New creation added successfully!"
      );

      closeForm();
      setProducts(await loadProducts());
    } catch (error) {
      console.error("Save product error:", error);
      alert(error.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    const confirmDelete = window.confirm(
      "Are you sure you want to remove this handmade creation?"
    );

    if (!confirmDelete) return;

    const token = getToken();

    if (!token) {
      alert("Please log in again as an administrator.");
      return;
    }

    try {
      const response = await fetch(`${API_URL}/products/${id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(data.message || "Unable to delete product.");
      }

      setProducts((previous) =>
        previous.filter((product) => product.id !== id)
      );

      alert("Creation removed successfully!");
    } catch (error) {
      console.error("Delete product error:", error);
      alert(error.message);
    }
  };

  const formatPrice = (price) =>
    `₹${Number(price || 0).toLocaleString("en-IN")}`;

  return (
    <div className="admin-products-page">
      <aside className="admin-products-sidebar">
        <Link to="/" className="admin-products-brand">
          THE COZY STITCH
        </Link>

        <p className="admin-sidebar-label">MANAGEMENT STUDIO</p>

        <Link to="/admin" className="admin-side-link">
          <Package size={17} />
          Dashboard
        </Link>

        <Link to="/admin/products" className="admin-side-link active">
          <Package size={17} />
          Products
        </Link>

        <Link to="/orders" className="admin-side-link">
          <Heart size={17} />
          Orders
        </Link>

        <Link to="/" className="admin-side-link">
          <ArrowLeft size={17} />
          View Store
        </Link>

        <div className="admin-products-sidebar-bottom">
          <span>THE COZY STITCH</span>
          <p>HANDMADE WITH LOVE, STITCH BY STITCH</p>
        </div>
      </aside>

      <main className="admin-products-main">
        <motion.header
          className="admin-products-header"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <div>
            <p className="admin-eyebrow">
              THE COZY STITCH / INVENTORY
            </p>

            <h1>
              Your Handmade <i>Collection.</i>
            </h1>

            <p>
              Every little creation deserves a beautiful place.
            </p>
          </div>

          <button
            className="admin-add-product-btn"
            onClick={openAddForm}
          >
            <Plus size={17} />
            Add Creation
          </button>
        </motion.header>

        <AnimatePresence>
          {showForm && (
            <motion.form
              className="admin-product-form"
              onSubmit={handleSubmit}
              initial={{ opacity: 0, y: 20, height: 0 }}
              animate={{ opacity: 1, y: 0, height: "auto" }}
              exit={{ opacity: 0, y: 15, height: 0 }}
            >
              <div className="admin-form-heading">
                <div>
                  <span className="admin-eyebrow">
                    {editingId
                      ? "REFINE YOUR CREATION"
                      : "A NEW LITTLE CREATION"}
                  </span>

                  <h2>
                    {editingId ? "Edit Product" : "Add New Product"}
                  </h2>
                </div>

                <button
                  type="button"
                  className="admin-close-form"
                  onClick={closeForm}
                  aria-label="Close product form"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="admin-form-grid">
                <input
                  name="name"
                  placeholder="Product Name"
                  value={formData.name}
                  onChange={handleChange}
                  required
                />

                <input
                  name="category"
                  placeholder="Category (Bags, Keychains, Flowers...)"
                  value={formData.category}
                  onChange={handleChange}
                  required
                />

                <input
                  name="price"
                  type="number"
                  placeholder="Selling Price (₹)"
                  value={formData.price}
                  onChange={handleChange}
                  required
                  min="0"
                  step="0.01"
                />

                <input
                  name="old_price"
                  type="number"
                  placeholder="Original Price (₹)"
                  value={formData.old_price}
                  onChange={handleChange}
                  min="0"
                  step="0.01"
                />

                <input
                  name="image"
                  type="url"
                  placeholder="Product Image URL"
                  value={formData.image}
                  onChange={handleChange}
                />

                <input
                  name="tag"
                  placeholder="Tag (BESTSELLER / NEW)"
                  value={formData.tag}
                  onChange={handleChange}
                />

                <input
                  name="stock"
                  type="number"
                  placeholder="Available Stock"
                  value={formData.stock}
                  onChange={handleChange}
                  required
                  min="0"
                  step="1"
                />
              </div>

              <textarea
                name="description"
                placeholder="Tell customers about this handmade creation..."
                value={formData.description}
                onChange={handleChange}
              />

              <button
                type="submit"
                className="admin-save-product-btn"
                disabled={saving}
              >
                <Save size={16} />
                {saving
                  ? "SAVING..."
                  : editingId
                    ? "UPDATE CREATION"
                    : "SAVE CREATION"}
              </button>
            </motion.form>
          )}
        </AnimatePresence>

        <section className="admin-products-section">
          <div className="admin-products-section-heading">
            <div>
              <span className="admin-eyebrow">YOUR INVENTORY</span>
              <h2>All Creations</h2>
              <p>
                {products.length} handmade{" "}
                {products.length === 1 ? "creation" : "creations"} in your store
              </p>
            </div>
          </div>

          {loading ? (
            <div className="admin-loading">
              <Package size={28} />
              <p>Gathering your handmade creations...</p>
            </div>
          ) : products.length === 0 ? (
            <div className="admin-empty-products">
              <Package size={35} />
              <h3>Your collection is waiting.</h3>
              <p>Add your first handmade creation to get started.</p>

              <button onClick={openAddForm}>
                <Plus size={16} />
                ADD YOUR FIRST CREATION
              </button>
            </div>
          ) : (
            <motion.div
              className="admin-products-grid"
              initial="hidden"
              animate="visible"
              variants={{
                hidden: { opacity: 0 },
                visible: {
                  opacity: 1,
                  transition: { staggerChildren: 0.08 },
                },
              }}
            >
              {products.map((product) => (
                <motion.article
                  className="admin-product-card"
                  key={product.id}
                  variants={{
                    hidden: { opacity: 0, y: 20 },
                    visible: {
                      opacity: 1,
                      y: 0,
                      transition: { duration: 0.45 },
                    },
                  }}
                  whileHover={{ y: -6 }}
                >
                  <div className="admin-product-image">
                    {product.image ? (
                      <img
                        src={product.image}
                        alt={product.name}
                        loading="lazy"
                      />
                    ) : (
                      <div className="admin-product-image-placeholder">
                        <Package size={36} />
                      </div>
                    )}

                    {product.tag && <span>{product.tag}</span>}
                  </div>

                  <div className="admin-product-info">
                    <p>{product.category || "HANDMADE"}</p>
                    <h3>{product.name}</h3>

                    <div className="admin-product-price">
                      <strong>{formatPrice(product.price)}</strong>

                      {product.old_price && (
                        <del>{formatPrice(product.old_price)}</del>
                      )}
                    </div>

                    <div className="admin-product-bottom">
                      <span>
                        Stock: {product.stock ?? 0}
                      </span>

                      <div className="admin-product-actions">
                        <button
                          className="admin-edit-btn"
                          onClick={() => handleEdit(product)}
                          title="Edit creation"
                          aria-label={`Edit ${product.name}`}
                        >
                          <Pencil size={16} />
                        </button>

                        <button
                          className="admin-delete-btn"
                          onClick={() => handleDelete(product.id)}
                          title="Delete creation"
                          aria-label={`Delete ${product.name}`}
                        >
                          <Trash2 size={17} />
                        </button>
                      </div>
                    </div>
                  </div>
                </motion.article>
              ))}
            </motion.div>
          )}
        </section>

        <footer className="admin-products-footer">
          MADE WITH LOVE, STITCH BY STITCH <Heart size={13} />
        </footer>
      </main>
    </div>
  );
}

export default AdminProducts;
