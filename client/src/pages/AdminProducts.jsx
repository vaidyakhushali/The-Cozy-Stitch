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
  ImagePlus,
  Upload,
} from "lucide-react";
import { API_BASE_URL } from "../config/api";
import "../styles/AdminProducts.css";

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

const getImageUrl = (image) => {
  if (!image || typeof image !== "string") return "";

  const trimmedImage = image.trim();

  if (!trimmedImage) return "";

  if (
    trimmedImage.startsWith("http://") ||
    trimmedImage.startsWith("https://") ||
    trimmedImage.startsWith("data:")
  ) {
    return trimmedImage;
  }

  const backendUrl = API_BASE_URL.replace(/\/api\/?$/, "");

  return `${backendUrl}${trimmedImage.startsWith("/") ? "" : "/"}${trimmedImage}`;
};

function AdminProducts() {
  const [products, setProducts] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState(emptyForm);

  const [selectedImage, setSelectedImage] = useState(null);
  const [imagePreview, setImagePreview] = useState("");
  const [removeExistingImage, setRemoveExistingImage] = useState(false);
  const [previewError, setPreviewError] = useState(false);

  const getToken = () =>
    localStorage.getItem("token") ||
    localStorage.getItem("authToken") ||
    localStorage.getItem("TheCozyStitchToken");

  const loadProducts = useCallback(async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/products`);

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

  //*CLEAN UP IMAGE PREVIEW URL
  useEffect(() => {
    return () => {
      if (imagePreview.startsWith("blob:")) {
        URL.revokeObjectURL(imagePreview);
      }
    };
  }, [imagePreview]);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  //*IMAGE UPLOAD
  const handleImageChange = (e) => {
    const file = e.target.files?.[0];

    if (!file) return;

    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

    if (!allowedTypes.includes(file.type)) {
      alert("Please select a JPG, PNG or WEBP image.");
      e.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      alert("Image size must not exceed 5 MB.");
      e.target.value = "";
      return;
    }

    setSelectedImage(file);
    setImagePreview(URL.createObjectURL(file));
    setPreviewError(false);
    setRemoveExistingImage(false);
  };

  const handleRemoveImage = () => {
    setSelectedImage(null);
    setImagePreview("");
    setPreviewError(false);
    setRemoveExistingImage(true);

    const fileInput = document.getElementById("product-image-input");

    if (fileInput) {
      fileInput.value = "";
    }
  };

  const resetImage = () => {
    setSelectedImage(null);
    setImagePreview("");
    setPreviewError(false);
    setRemoveExistingImage(false);
  };

  //*ADD PRODUCT
  const openAddForm = () => {
    setEditingId(null);
    setFormData(emptyForm);
    resetImage();
    setShowForm(true);

    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  //*EDIT PRODUCT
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

    setSelectedImage(null);
    setImagePreview(getImageUrl(product.image));
    setPreviewError(false);
    setRemoveExistingImage(false);

    setShowForm(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  //*CLOSE FORM
  const closeForm = () => {
    setShowForm(false);
    setEditingId(null);
    setFormData(emptyForm);
    resetImage();
  };

  //*SAVE PRODUCT
  const handleSubmit = async (e) => {
    e.preventDefault();

    const token = getToken();

    if (!token) {
      alert("Please log in again as an administrator.");
      return;
    }

    setSaving(true);

    const productData = new FormData();

    productData.append("name", formData.name.trim());
    productData.append("category", formData.category);
    productData.append("price", Number(formData.price));

    productData.append(
      "old_price",
      formData.old_price ? Number(formData.old_price) : "",
    );

    productData.append("tag", formData.tag);
    productData.append("description", formData.description);
    productData.append("stock", Number(formData.stock));

    if (selectedImage) {
      productData.append("image", selectedImage);
    } else if (removeExistingImage) {
      productData.append("image", "");
    } else if (editingId) {
      productData.append("image", formData.image);
    }

    try {
      const response = await fetch(
        editingId
          ? `${API_BASE_URL}/products/${editingId}`
          : `${API_BASE_URL}/products`,
        {
          method: editingId ? "PUT" : "POST",
          headers: {
            Authorization: `Bearer ${token}`,
          },
          body: productData,
        },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to save product.");
      }

      alert(
        editingId
          ? "Creation updated successfully!"
          : "New creation added successfully!",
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

  //*DELETE PRODUCT
  const handleDelete = async (id) => {
    const confirmDelete = window.confirm(
      "Are you sure you want to remove this handmade creation?",
    );

    if (!confirmDelete) return;

    const token = getToken();

    if (!token) {
      alert("Please log in again as an administrator.");
      return;
    }

    try {
      const response = await fetch(`${API_BASE_URL}/products/${id}`, {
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
        previous.filter((product) => product.id !== id),
      );

      alert("Creation removed successfully!");
    } catch (error) {
      console.error("Delete product error:", error);
      alert(error.message);
    }
  };

  const formatPrice = (price) =>
    `₹${Number(price || 0).toLocaleString("en-IN")}`;

  //*HANDLE BROKEN PRODUCT IMAGES
  const handleProductImageError = (e) => {
    e.currentTarget.style.display = "none";

    const placeholder = e.currentTarget.parentElement.querySelector(
      ".admin-product-image-placeholder",
    );

    if (placeholder) {
      placeholder.style.display = "grid";
    }
  };

  return (
    <div className="admin-products-page">
      <main className="admin-products-main">
        {/* HEADER */}
        <motion.header
          className="admin-products-header"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <div className="admin-products-heading-content">
            <p className="admin-eyebrow">THE COZY STITCH / INVENTORY</p>

            <h1>
              Your Handmade <i>Collection.</i>
            </h1>

            <p>Every little creation deserves a beautiful place.</p>
          </div>

          <div className="admin-products-header-actions">
            <Link to="/admin" className="admin-back-dashboard">
              <ArrowLeft size={16} />
              Dashboard
            </Link>

            <button
              type="button"
              className="admin-add-product-btn"
              onClick={openAddForm}
            >
              <Plus size={17} />
              Add Creation
            </button>
          </div>
        </motion.header>

        {/* ADD / EDIT FORM */}
        <AnimatePresence>
          {showForm && (
            <motion.form
              className="admin-product-form"
              onSubmit={handleSubmit}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 15 }}
              transition={{ duration: 0.3 }}
            >
              <div className="admin-form-heading">
                <div>
                  <span className="admin-eyebrow">
                    {editingId
                      ? "REFINE YOUR CREATION"
                      : "A NEW LITTLE CREATION"}
                  </span>

                  <h2>{editingId ? "Edit Product" : "Add New Product"}</h2>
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

              {/* IMAGE UPLOAD */}
              <div className="admin-image-upload-section">
                <label className="admin-image-upload-label">
                  Product Image
                </label>

                <input
                  id="product-image-input"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleImageChange}
                  hidden
                />

                {imagePreview && !previewError ? (
                  <div className="admin-image-preview-wrapper">
                    <img
                      src={imagePreview}
                      alt="Product preview"
                      className="admin-image-preview"
                      onError={() => setPreviewError(true)}
                    />

                    <div className="admin-image-preview-actions">
                      <label
                        htmlFor="product-image-input"
                        className="admin-change-image-btn"
                      >
                        <Upload size={16} />
                        Change Image
                      </label>

                      <button
                        type="button"
                        className="admin-remove-image-btn"
                        onClick={handleRemoveImage}
                      >
                        <Trash2 size={16} />
                        Remove
                      </button>
                    </div>
                  </div>
                ) : (
                  <label
                    htmlFor="product-image-input"
                    className="admin-image-upload-box"
                  >
                    <ImagePlus size={32} />

                    <strong>Browse Product Image</strong>

                    <span>Click to select an image from your computer</span>

                    <small>JPG, PNG, WEBP · Maximum 5 MB</small>
                  </label>
                )}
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

        {/* PRODUCT SECTION */}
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

              <button type="button" onClick={openAddForm}>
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
                  {/* PRODUCT IMAGE WITH FALLBACK */}
                  <div className="admin-product-image">
                    {product.image && (
                      <img
                        src={getImageUrl(product.image)}
                        alt={product.name}
                        loading="lazy"
                        onError={handleProductImageError}
                      />
                    )}

                    <div
                      className="admin-product-image-placeholder"
                      style={{
                        display: product.image ? "none" : "grid",
                      }}
                    >
                      <Package size={36} />
                    </div>

                    {product.tag && <span>{product.tag}</span>}
                  </div>

                  {/* PRODUCT DETAILS */}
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
                      <span>Stock: {product.stock ?? 0}</span>

                      <div className="admin-product-actions">
                        <button
                          type="button"
                          className="admin-edit-btn"
                          onClick={() => handleEdit(product)}
                          title="Edit creation"
                          aria-label={`Edit ${product.name}`}
                        >
                          <Pencil size={16} />
                        </button>

                        <button
                          type="button"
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

        {/* FOOTER */}
        <footer className="admin-products-footer">  
          MADE WITH LOVE, STITCH BY STITCH
          <Heart size={13} />
        </footer>
      </main>
    </div>
  );
}

export default AdminProducts;
