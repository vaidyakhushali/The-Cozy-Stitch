import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  LayoutDashboard,
  ShoppingBag,
  Package,
  Boxes,
  Heart,
  Search,
  RefreshCw,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Pencil,
  X,
  Plus,
  Minus,
  ArrowUpRight,
  Warehouse,
} from "lucide-react";
import AdminMobileNav from "../pages/AdminMobileNav";
import { API_BASE_URL } from "../config/api";
import "../styles/AdminInventory.css";

const filters = ["All", "In Stock", "Low Stock", "Out of Stock"];
const LOW_STOCK_LIMIT = 5;
const getImageUrl = (image) => {
  if (!image || typeof image !== "string") return "";
  if (/^(https?:\/\/|data:|blob:)/i.test(image)) return image;

  const backendUrl = API_BASE_URL.replace(/\/api\/?$/, "");
  return `${backendUrl}${image.startsWith("/") ? "" : "/"}${image}`;
};

const getStockStatus = (stock) => {
  const value = Number(stock || 0);
  if (value <= 0) return "out";
  if (value <= LOW_STOCK_LIMIT) return "low";
  return "healthy";
};

function AdminInventory() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [activeFilter, setActiveFilter] = useState("All");
  const [editingProduct, setEditingProduct] = useState(null);
  const [newStock, setNewStock] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [messageError, setMessageError] = useState(false);

  const fetchProducts = useCallback(async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/products`);
      if (!response.ok) throw new Error("Unable to load inventory.");

      const data = await response.json();
      setProducts(Array.isArray(data) ? data : []);
      setError("");
    } catch (err) {
      setError(err.message || "Something went wrong while loading products.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void Promise.resolve().then(fetchProducts);
  }, [fetchProducts]);

  const stats = useMemo(() => {
    const totalUnits = products.reduce(
      (sum, product) => sum + Math.max(0, Number(product.stock) || 0),
      0,
    );

    const low = products.filter(
      (product) => getStockStatus(product.stock) === "low",
    ).length;

    const out = products.filter(
      (product) => getStockStatus(product.stock) === "out",
    ).length;

    return [
      {
        label: "Total products",
        value: products.length,
        icon: Package,
        tone: "rose",
      },
      {
        label: "Units in stock",
        value: totalUnits,
        icon: Warehouse,
        tone: "violet",
      },
      {
        label: "Low stock items",
        value: low,
        icon: AlertTriangle,
        tone: "amber",
      },
      { label: "Out of stock", value: out, icon: XCircle, tone: "red" },
    ];
  }, [products]);

  const filteredProducts = useMemo(() => {
    const term = search.trim().toLowerCase();

    return products.filter((product) => {
      const matchesSearch =
        !term ||
        [product.name, product.category, product.tag, product.id].some(
          (value) =>
            String(value || "")
              .toLowerCase()
              .includes(term),
        );

      const status = getStockStatus(product.stock);
      const matchesFilter =
        activeFilter === "All" ||
        (activeFilter === "In Stock" && status === "healthy") ||
        (activeFilter === "Low Stock" && status === "low") ||
        (activeFilter === "Out of Stock" && status === "out");

      return matchesSearch && matchesFilter;
    });
  }, [products, search, activeFilter]);

  const openStockEditor = (product) => {
    setEditingProduct(product);
    setNewStock(String(Math.max(0, Number(product.stock) || 0)));
    setMessage("");
  };

  const saveStock = async (event) => {
    event.preventDefault();

    const stockValue = Number(newStock);
    if (!Number.isInteger(stockValue) || stockValue < 0) {
      setMessageError(true);
      setMessage("Enter a valid whole number equal to or greater than zero.");
      return;
    }

    setSaving(true);
    setMessage("");

    try {
      const token = localStorage.getItem("token");
      if (!token) throw new Error("Please log in again.");

      const response = await fetch(
        `${API_BASE_URL}/products/${encodeURIComponent(editingProduct.id)}/stock`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ stock: stockValue }),
        },
      );

      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(result.message || "Unable to update stock.");
      }

      setProducts((previous) =>
        previous.map((product) =>
          String(product.id) === String(editingProduct.id)
            ? { ...product, stock: stockValue }
            : product,
        ),
      );

      setEditingProduct(null);
      setMessageError(false);
      setMessage(`Stock updated for ${editingProduct.name}.`);
    } catch (err) {
      setMessageError(true);
      setMessage(err.message || "Stock update failed.");
    } finally {
      setSaving(false);
    }
  };

  const getImage = (product) =>
    getImageUrl(
      product.image || product.image_url || product.product_image || "",
    );

  return (
    <motion.main
      className="admin-inventory-page"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.45 }}
    >
      {/* SIDEBAR */}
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

          <Link to="/admin/products">
            <Package size={18} />
            <span>Products</span>
          </Link>

          <Link to="/admin/inventory" className="active">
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

      <AdminMobileNav active="inventory" />
      <section className="admin-inventory-main">
        <motion.header
          className="inventory-heading"
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <div>
            <span className="inventory-eyebrow">
              THE COZY STITCH / MANAGEMENT
            </span>
            <h1>
              Inventory <span>♡</span>
            </h1>
            <p>Keep track of every handmade piece in your store.</p>
          </div>
          <button
            className="inventory-refresh"
            type="button"
            onClick={() => {
              setRefreshing(true);
              fetchProducts();
            }}
            disabled={refreshing}
          >
            <RefreshCw
              size={16}
              className={refreshing ? "inventory-spinning" : ""}
            />
            {refreshing ? "Refreshing..." : "Refresh"}
          </button>
        </motion.header>

        <AnimatePresence>
          {message && (
            <motion.div
              className={`inventory-message ${messageError ? "is-error" : "is-success"}`}
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
            >
              {messageError ? (
                <AlertTriangle size={17} />
              ) : (
                <CheckCircle2 size={17} />
              )}
              {message}
              <button
                type="button"
                onClick={() => setMessage("")}
                aria-label="Dismiss"
              >
                <X size={16} />
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="inventory-stat-grid">
          {stats.map((stat, index) => {
            const Icon = stat.icon;
            return (
              <motion.article
                className={`inventory-stat-card ${stat.tone}`}
                key={stat.label}
                initial={{ opacity: 0, y: 22 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.08, duration: 0.45 }}
                whileHover={{ y: -5 }}
              >
                <span className="inventory-stat-icon">
                  <Icon size={19} />
                </span>
                <div>
                  <p>{stat.label}</p>
                  <strong>{stat.value.toLocaleString("en-IN")}</strong>
                </div>
                <span className="inventory-stat-decoration" />
              </motion.article>
            );
          })}
        </div>

        <section className="inventory-panel">
          <div className="inventory-panel-heading">
            <div>
              <span className="inventory-section-kicker">STOCK OVERVIEW</span>
              <h2>Your products</h2>
              <p>Search products, check stock levels and make updates.</p>
            </div>
            <span className="inventory-result-count">
              {filteredProducts.length}{" "}
              {filteredProducts.length === 1 ? "product" : "products"}
            </span>
          </div>

          <div className="inventory-toolbar">
            <label className="inventory-search">
              <Search size={17} />
              <input
                type="search"
                placeholder="Search by product or category..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </label>

            <div className="inventory-filters">
              {filters.map((filter) => (
                <button
                  key={filter}
                  type="button"
                  className={activeFilter === filter ? "selected" : ""}
                  onClick={() => setActiveFilter(filter)}
                >
                  {filter}
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <div className="inventory-loading">
              <span className="inventory-loader" />
              <p>Gathering your products...</p>
            </div>
          ) : error ? (
            <div className="inventory-empty">
              <AlertTriangle size={30} />
              <h3>Could not load inventory</h3>
              <p>{error}</p>
              <button
                type="button"
                onClick={() => {
                  setLoading(true);
                  fetchProducts();
                }}
              >
                Try again
              </button>
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="inventory-empty">
              <Boxes size={32} />
              <h3>No products found</h3>
              <p>Try another search term or choose a different stock filter.</p>
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setActiveFilter("All");
                }}
              >
                Clear filters
              </button>
            </div>
          ) : (
            <div className="inventory-table-wrap">
              <table className="inventory-table">
                <thead>
                  <tr>
                    <th>PRODUCT</th>
                    <th>CATEGORY</th>
                    <th>PRICE</th>
                    <th>AVAILABLE STOCK</th>
                    <th>STATUS</th>
                    <th>ACTION</th>
                  </tr>
                </thead>
                <tbody>
                  <AnimatePresence mode="popLayout">
                    {filteredProducts.map((product, index) => {
                      const stock = Math.max(0, Number(product.stock) || 0);
                      const status = getStockStatus(stock);
                      const barWidth = Math.min(100, (stock / 30) * 100);

                      return (
                        <motion.tr
                          key={product.id}
                          layout
                          initial={{ opacity: 0, x: -14 }}
                          animate={{ opacity: 1, x: 0 }}
                          exit={{ opacity: 0, x: 14 }}
                          transition={{ delay: Math.min(index * 0.025, 0.3) }}
                        >
                          <td>
                            <div className="inventory-product-cell">
                              <div className="inventory-product-image">
                                {getImage(product) ? (
                                  <img
                                    src={getImage(product)}
                                    alt={product.name}
                                  />
                                ) : (
                                  <Package size={20} />
                                )}
                              </div>
                              <div>
                                <strong>
                                  {product.name || "Untitled product"}
                                </strong>
                                <small>Product #{product.id}</small>
                              </div>
                            </div>
                          </td>
                          <td>
                            <span className="inventory-category">
                              {product.category || "Uncategorised"}
                            </span>
                          </td>
                          <td className="inventory-price">
                            ₹
                            {Number(product.price || 0).toLocaleString("en-IN")}
                          </td>
                          <td>
                            <div className="inventory-stock-cell">
                              <strong>
                                {stock} <small>units</small>
                              </strong>
                              <div className="inventory-stock-track">
                                <motion.span
                                  className={`stock-fill ${status}`}
                                  initial={{ width: 0 }}
                                  animate={{ width: `${barWidth}%` }}
                                  transition={{
                                    duration: 0.8,
                                    delay: index * 0.025,
                                  }}
                                />
                              </div>
                            </div>
                          </td>
                          <td>
                            <span className={`inventory-status ${status}`}>
                              {status === "healthy" ? (
                                <CheckCircle2 size={13} />
                              ) : status === "low" ? (
                                <AlertTriangle size={13} />
                              ) : (
                                <XCircle size={13} />
                              )}
                              {status === "healthy"
                                ? "In stock"
                                : status === "low"
                                  ? "Low stock"
                                  : "Out of stock"}
                            </span>
                          </td>
                          <td>
                            <button
                              type="button"
                              className="inventory-edit-btn"
                              onClick={() => openStockEditor(product)}
                            >
                              <Pencil size={14} /> Edit stock
                            </button>
                          </td>
                        </motion.tr>
                      );
                    })}
                  </AnimatePresence>
                </tbody>
              </table>
            </div>
          )}
        </section>

        <motion.section
          className="inventory-alert-strip"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25 }}
        >
          <div className="inventory-alert-icon">
            <AlertTriangle size={20} />
          </div>
          <div>
            <strong>Stock reminder</strong>
            <p>
              Products with 5 or fewer units are marked as low stock. Keep an
              eye on these items before they sell out.
            </p>
          </div>
          <button type="button" onClick={() => setActiveFilter("Low Stock")}>
            View low stock <ArrowUpRight size={15} />
          </button>
        </motion.section>
      </section>

      <AnimatePresence>
        {editingProduct && (
          <motion.div
            className="inventory-modal-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onMouseDown={(event) => {
              if (event.target === event.currentTarget && !saving)
                setEditingProduct(null);
            }}
          >
            <motion.form
              className="inventory-edit-modal"
              onSubmit={saveStock}
              initial={{ opacity: 0, scale: 0.92, y: 22 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 12 }}
              transition={{ type: "spring", stiffness: 280, damping: 25 }}
            >
              <button
                type="button"
                className="inventory-modal-close"
                onClick={() => !saving && setEditingProduct(null)}
                aria-label="Close"
              >
                <X size={18} />
              </button>
              <span className="inventory-modal-icon">
                <Boxes size={22} />
              </span>
              <span className="inventory-section-kicker">UPDATE PRODUCT</span>
              <h2>Edit stock quantity</h2>
              <p className="inventory-modal-product">{editingProduct.name}</p>

              <label
                className="inventory-stock-label"
                htmlFor="inventory-stock-input"
              >
                Available quantity
              </label>
              <div className="inventory-number-control">
                <button
                  type="button"
                  onClick={() =>
                    setNewStock(String(Math.max(0, Number(newStock || 0) - 1)))
                  }
                >
                  <Minus size={16} />
                </button>
                <input
                  id="inventory-stock-input"
                  type="number"
                  min="0"
                  step="1"
                  value={newStock}
                  onChange={(event) => setNewStock(event.target.value)}
                  required
                />
                <button
                  type="button"
                  onClick={() =>
                    setNewStock(String(Math.max(0, Number(newStock || 0) + 1)))
                  }
                >
                  <Plus size={16} />
                </button>
              </div>
              <p className="inventory-modal-hint">
                Set the number of units currently available for sale.
              </p>

              <div className="inventory-modal-actions">
                <button
                  type="button"
                  className="inventory-cancel-btn"
                  onClick={() => setEditingProduct(null)}
                  disabled={saving}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inventory-save-btn"
                  disabled={saving}
                >
                  {saving ? "Saving..." : "Save changes"}
                </button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.main>
  );
}

export default AdminInventory;
