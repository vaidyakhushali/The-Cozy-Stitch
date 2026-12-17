import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowUpRight,
  Boxes,
  LayoutDashboard,
  ShoppingBag,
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
  Search,
  RefreshCw,
  AlertTriangle,
  XCircle,
} from "lucide-react";
import AdminMobileNav from "../pages/AdminMobileNav";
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

  const value = image.trim();
  if (!value) return "";

  if (/^(https?:\/\/|data:|blob:)/i.test(value)) return value;

  const backendUrl = API_BASE_URL.replace(/\/api\/?$/, "");
  return `${backendUrl}${value.startsWith("/") ? "" : "/"}${value}`;
};

const getProductImage = (product) =>
  product.image || product.image_url || product.product_image || "";

const getStockStatus = (stock) => {
  const quantity = Number(stock ?? 0);

  if (quantity <= 0) return "out";
  if (quantity <= 5) return "low";
  return "available";
};

function AdminProducts() {
  const [products, setProducts] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState(emptyForm);

  const [selectedImage, setSelectedImage] = useState(null);
  const [imagePreview, setImagePreview] = useState("");
  const [removeExistingImage, setRemoveExistingImage] = useState(false);
  const [previewError, setPreviewError] = useState(false);

  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [stockFilter, setStockFilter] = useState("all");
  const [sortBy, setSortBy] = useState("newest");

  const getToken = () =>
    localStorage.getItem("token") ||
    localStorage.getItem("authToken") ||
    localStorage.getItem("TheCozyStitchToken");

  const loadProducts = useCallback(async () => {
    const response = await fetch(`${API_BASE_URL}/products`);

    if (!response.ok) {
      throw new Error("Unable to load products. Please check your backend.");
    }

    const data = await response.json();

    if (!Array.isArray(data)) {
      throw new Error("The server returned an invalid product list.");
    }

    return data;
  }, []);

  const refreshProducts = useCallback(async () => {
    setLoading(true);
    setLoadError("");

    try {
      const data = await loadProducts();
      setProducts(data);
    } catch (error) {
      console.error("Product loading error:", error);
      setLoadError(error.message || "Unable to load inventory.");
    } finally {
      setLoading(false);
    }
  }, [loadProducts]);

  useEffect(() => {
    let isCancelled = false;

    loadProducts()
      .then((data) => {
        if (!isCancelled) {
          setProducts(data);
          setLoading(false);
        }
      })
      .catch((error) => {
        if (!isCancelled) {
          console.error("Product loading error:", error);
          setLoadError(error.message || "Unable to load inventory.");
          setLoading(false);
        }
      });

    return () => {
      isCancelled = true;
    };
  }, [loadProducts]);

  useEffect(() => {
    return () => {
      if (imagePreview.startsWith("blob:")) {
        URL.revokeObjectURL(imagePreview);
      }
    };
  }, [imagePreview]);

  const inventory = useMemo(() => {
    const totalStock = products.reduce(
      (sum, product) => sum + Math.max(0, Number(product.stock) || 0),
      0,
    );

    const lowStock = products.filter(
      (product) => getStockStatus(product.stock) === "low",
    ).length;

    const outOfStock = products.filter(
      (product) => getStockStatus(product.stock) === "out",
    ).length;

    return {
      totalProducts: products.length,
      totalStock,
      lowStock,
      outOfStock,
    };
  }, [products]);

  const categories = useMemo(
    () =>
      [
        ...new Set(products.map((product) => product.category).filter(Boolean)),
      ].sort((a, b) => a.localeCompare(b)),
    [products],
  );

  const filteredProducts = useMemo(() => {
    let result = [...products];

    if (search.trim()) {
      const term = search.trim().toLowerCase();

      result = result.filter((product) =>
        `${product.name || ""} ${product.category || ""} ${product.tag || ""}`
          .toLowerCase()
          .includes(term),
      );
    }

    if (categoryFilter !== "all") {
      result = result.filter((product) => product.category === categoryFilter);
    }

    if (stockFilter !== "all") {
      result = result.filter(
        (product) => getStockStatus(product.stock) === stockFilter,
      );
    }

    if (sortBy === "price-low") {
      result.sort((a, b) => Number(a.price) - Number(b.price));
    } else if (sortBy === "price-high") {
      result.sort((a, b) => Number(b.price) - Number(a.price));
    } else if (sortBy === "stock-low") {
      result.sort((a, b) => Number(a.stock) - Number(b.stock));
    } else if (sortBy === "stock-high") {
      result.sort((a, b) => Number(b.stock) - Number(a.stock));
    } else if (sortBy === "name") {
      result.sort((a, b) => (a.name || "").localeCompare(b.name || ""));
    }

    return result;
  }, [products, search, categoryFilter, stockFilter, sortBy]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((previous) => ({ ...previous, [name]: value }));
  };

  const resetImage = () => {
    setSelectedImage(null);
    setImagePreview("");
    setPreviewError(false);
    setRemoveExistingImage(false);
  };

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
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

    const input = document.getElementById("product-image-input");
    if (input) input.value = "";
  };

  const openAddForm = () => {
    setEditingId(null);
    setFormData(emptyForm);
    resetImage();
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleEdit = (product) => {
    const image = getProductImage(product);

    setEditingId(product.id);
    setFormData({
      name: product.name || "",
      category: product.category || "",
      price: product.price ?? "",
      old_price: product.old_price ?? "",
      image,
      tag: product.tag || "",
      description: product.description || "",
      stock: product.stock ?? 0,
    });

    setSelectedImage(null);
    setImagePreview(getImageUrl(image));
    setPreviewError(false);
    setRemoveExistingImage(false);
    setShowForm(true);

    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const closeForm = () => {
    if (saving) return;

    setShowForm(false);
    setEditingId(null);
    setFormData(emptyForm);
    resetImage();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const token = getToken();

    if (!token) {
      alert("Please log in again as an administrator.");
      return;
    }

    const price = Number(formData.price);
    const oldPrice =
      formData.old_price === "" ? null : Number(formData.old_price);
    const stock = Number(formData.stock);

    if (!Number.isFinite(price) || price < 0) {
      alert("Enter a valid selling price.");
      return;
    }

    if (oldPrice !== null && (!Number.isFinite(oldPrice) || oldPrice < 0)) {
      alert("Enter a valid original price.");
      return;
    }

    if (!Number.isInteger(stock) || stock < 0) {
      alert("Stock must be a whole number greater than or equal to zero.");
      return;
    }

    setSaving(true);

    const productData = new FormData();
    productData.append("name", formData.name.trim());
    productData.append("category", formData.category);
    productData.append("price", price);
    productData.append("old_price", oldPrice ?? "");
    productData.append("tag", formData.tag);
    productData.append("description", formData.description);
    productData.append("stock", stock);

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
          headers: { Authorization: `Bearer ${token}` },
          body: productData,
        },
      );

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(data.message || "Unable to save product.");
      }

      alert(
        editingId
          ? "Creation updated successfully!"
          : "New creation added successfully!",
      );

      setShowForm(false);
      setEditingId(null);
      setFormData(emptyForm);
      resetImage();

      await refreshProducts();
    } catch (error) {
      console.error("Save product error:", error);
      alert(error.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (deletingId !== null) return;

    if (
      !window.confirm("Are you sure you want to remove this handmade creation?")
    ) {
      return;
    }

    const token = getToken();

    if (!token) {
      alert("Please log in again as an administrator.");
      return;
    }

    setDeletingId(id);

    try {
      const response = await fetch(`${API_BASE_URL}/products/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(data.message || "Unable to delete product.");
      }

      setProducts((previous) =>
        previous.filter((product) => String(product.id) !== String(id)),
      );

      alert("Creation removed successfully!");
    } catch (error) {
      console.error("Delete product error:", error);
      alert(error.message);
    } finally {
      setDeletingId(null);
    }
  };

  const formatPrice = (price) =>
    `₹${Number(price || 0).toLocaleString("en-IN")}`;

  const clearFilters = () => {
    setSearch("");
    setCategoryFilter("all");
    setStockFilter("all");
    setSortBy("newest");
  };

  const renderStockBadge = (stock) => {
    const status = getStockStatus(stock);

    if (status === "out") {
      return <span className="inventory-status out">Out of Stock</span>;
    }

    if (status === "low") {
      return <span className="inventory-status low">Low Stock</span>;
    }

    return <span className="inventory-status available">In Stock</span>;
  };

  const handleProductImageError = (e) => {
    e.currentTarget.style.display = "none";
    const placeholder = e.currentTarget.parentElement.querySelector(
      ".admin-product-image-placeholder",
    );
    if (placeholder) placeholder.style.display = "grid";
  };

  return (
    <div className="admin-products-layout">
      <aside className="admin-sidebar">
        <Link to="/admin" className="admin-brand">
          <span className="admin-brand-icon">
            <Heart size={23} />
          </span>
          <span>
            <strong>The Cozy Stitch</strong>
            <small>ADMIN PANEL</small>
          </span>
        </Link>

        <div className="admin-sidebar-label">WORKSPACE</div>

        <nav className="admin-sidebar-nav">
          <Link to="/admin">
            <LayoutDashboard size={18} />
            <span>Overview</span>
          </Link>

          <Link to="/admin/orders">
            <ShoppingBag size={18} />
            <span>Orders</span>
          </Link>

          <Link to="/admin/products" className="active">
            <Package size={18} />
            <span>Products</span>
          </Link>

          <Link to="/admin/inventory">
            <Boxes size={18} />
            <span>Inventory</span>
          </Link>
          
          <Link to="/admin/custom-orders">
            <Package size={18} />
            <span>Custom Orders </span>
          </Link>
        </nav>

        <div className="admin-sidebar-promo">
          <div className="admin-promo-icon">
            <Heart size={20} />
          </div>
          <strong>Keep creating beautiful things.</strong>
          <p>Your little handmade store is growing stitch by stitch.</p>
          <Link to="/">
            Visit store <ArrowUpRight size={14} />
          </Link>
        </div>

        <div className="admin-sidebar-bottom">
          <span className="admin-online-dot" />
          Store dashboard
          <small>Connected</small>
        </div>
      </aside>

      <AdminMobileNav active="products" />
      {/* MAIN CONTENT */}
      <main className="admin-products-page">
        <div className="admin-products-main">
          <motion.header
            className="admin-products-header"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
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

          {/* INVENTORY SUMMARY */}
          <section className="inventory-summary">
            <article className="inventory-summary-card">
              <span className="inventory-summary-icon">
                <Package size={20} />
              </span>
              <div>
                <small>Total Products</small>
                <strong>{inventory.totalProducts}</strong>
                <span>Listed creations</span>
              </div>
            </article>

            <article className="inventory-summary-card">
              <span className="inventory-summary-icon">
                <Boxes size={20} />
              </span>
              <div>
                <small>Total Stock Units</small>
                <strong>{inventory.totalStock}</strong>
                <span>Available units</span>
              </div>
            </article>

            <article className="inventory-summary-card warning">
              <span className="inventory-summary-icon">
                <AlertTriangle size={20} />
              </span>
              <div>
                <small>Low Stock</small>
                <strong>{inventory.lowStock}</strong>
                <span>1–5 units remaining</span>
              </div>
            </article>

            <article className="inventory-summary-card danger">
              <span className="inventory-summary-icon">
                <XCircle size={20} />
              </span>
              <div>
                <small>Out of Stock</small>
                <strong>{inventory.outOfStock}</strong>
                <span>Needs restocking</span>
              </div>
            </article>
          </section>

          {/* ADD / EDIT FORM */}
          <AnimatePresence>
            {showForm && (
              <motion.form
                className="admin-product-form"
                onSubmit={handleSubmit}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 15 }}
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
                    disabled={saving}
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
                  Showing {filteredProducts.length} of {products.length}{" "}
                  creations
                </p>
              </div>

              <button
                type="button"
                className="inventory-refresh-btn"
                onClick={refreshProducts}
                disabled={loading}
                title="Refresh inventory"
              >
                <RefreshCw size={16} className={loading ? "spinning" : ""} />
                Refresh
              </button>
            </div>

            {/* SEARCH AND FILTERS */}
            <div className="inventory-toolbar">
              <div className="inventory-search">
                <Search size={17} />
                <input
                  type="search"
                  placeholder="Search products or categories..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>

              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                aria-label="Filter by category"
              >
                <option value="all">All Categories</option>
                {categories.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>

              <select
                value={stockFilter}
                onChange={(e) => setStockFilter(e.target.value)}
                aria-label="Filter by stock status"
              >
                <option value="all">All Stock</option>
                <option value="available">In Stock</option>
                <option value="low">Low Stock</option>
                <option value="out">Out of Stock</option>
              </select>

              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                aria-label="Sort products"
              >
                <option value="newest">Default Order</option>
                <option value="name">Name</option>
                <option value="price-low">Price: Low to High</option>
                <option value="price-high">Price: High to Low</option>
                <option value="stock-low">Stock: Low to High</option>
                <option value="stock-high">Stock: High to Low</option>
              </select>

              <button
                type="button"
                className="inventory-clear-btn"
                onClick={clearFilters}
              >
                Clear
              </button>
            </div>

            {loading ? (
              <div className="admin-loading">
                <Package size={28} />
                <p>Gathering your handmade creations...</p>
              </div>
            ) : loadError ? (
              <div className="admin-empty-products">
                <AlertTriangle size={35} />
                <h3>Inventory couldn't be loaded.</h3>
                <p>{loadError}</p>
                <button type="button" onClick={refreshProducts}>
                  <RefreshCw size={16} />
                  TRY AGAIN
                </button>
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
            ) : filteredProducts.length === 0 ? (
              <div className="admin-empty-products">
                <Search size={35} />
                <h3>No matching creations.</h3>
                <p>Try changing your search or filters.</p>
                <button type="button" onClick={clearFilters}>
                  CLEAR FILTERS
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
                    transition: { staggerChildren: 0.06 },
                  },
                }}
              >
                {filteredProducts.map((product) => {
                  const image = getProductImage(product);

                  return (
                    <motion.article
                      className="admin-product-card"
                      key={product.id}
                      variants={{
                        hidden: { opacity: 0, y: 20 },
                        visible: {
                          opacity: 1,
                          y: 0,
                          transition: { duration: 0.4 },
                        },
                      }}
                      whileHover={{ y: -5 }}
                    >
                      <div className="admin-product-image">
                        {image && (
                          <img
                            src={getImageUrl(image)}
                            alt={product.name}
                            loading="lazy"
                            onError={handleProductImageError}
                          />
                        )}

                        <div
                          className="admin-product-image-placeholder"
                          style={{ display: image ? "none" : "grid" }}
                        >
                          <Package size={36} />
                        </div>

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

                        <div className="inventory-card-stock">
                          <span>Stock: {Number(product.stock ?? 0)}</span>
                          {renderStockBadge(product.stock)}
                        </div>

                        <div className="admin-product-bottom">
                          <span>Product ID: {product.id}</span>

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
                              disabled={deletingId !== null}
                              title="Delete creation"
                              aria-label={`Delete ${product.name}`}
                            >
                              {deletingId === product.id ? (
                                <RefreshCw size={16} className="spinning" />
                              ) : (
                                <Trash2 size={17} />
                              )}
                            </button>
                          </div>
                        </div>
                      </div>
                    </motion.article>
                  );
                })}
              </motion.div>
            )}
          </section>

          <footer className="admin-products-footer">
            THE COZY STITCH · MADE WITH LOVE, STITCH BY STITCH
            <Heart size={13} />
          </footer>
        </div>
      </main>
    </div>
  );
}

export default AdminProducts;
