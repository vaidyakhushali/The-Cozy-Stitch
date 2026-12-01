import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  LayoutDashboard,
  Package,
  ShoppingBag,
  Users,
  IndianRupee,
  Plus,
  ArrowUpRight,
  Heart,
  Clock,
  CheckCircle,
  AlertCircle,
} from "lucide-react";

import "../styles/AdminDashboard.css";

const API_URL = "http://localhost:5000/api";

const ORDER_STATUSES = [
  "Pending Payment",
  "Processing",
  "Shipped",
  "Delivered",
  "Cancelled",
];

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.12, delayChildren: 0.1 },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 25 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.55, ease: [0.22, 1, 0.36, 1] },
  },
};

function AdminDashboard() {
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updatingOrderId, setUpdatingOrderId] = useState(null);
  const [statusMessage, setStatusMessage] = useState("");
  const [statusError, setStatusError] = useState(false);

  // FETCH DASHBOARD DATA
  const fetchDashboardData = async (showLoading = true) => {
    if (showLoading) setLoading(true);

    try {
      const token = localStorage.getItem("token");

      if (!token) {
        throw new Error("Please log in again.");
      }

      const [productsResponse, ordersResponse] = await Promise.all([
        fetch(`${API_URL}/products`),
        fetch(`${API_URL}/orders`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }),
      ]);

      if (!productsResponse.ok) {
        throw new Error("Unable to fetch products.");
      }

      if (!ordersResponse.ok) {
        throw new Error("Unable to fetch orders.");
      }

      const productsData = await productsResponse.json();
      const ordersData = await ordersResponse.json();

      setProducts(Array.isArray(productsData) ? productsData : []);
      setOrders(Array.isArray(ordersData) ? ordersData : []);
      setError("");
    } catch (err) {
      console.error("Dashboard error:", err);
      setError(err.message || "Unable to load dashboard data.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timerId = setTimeout(() => {
      fetchDashboardData();
    }, 0);

    return () => clearTimeout(timerId);
  }, []);

  // UPDATE ORDER STATUS
  const handleStatusChange = async (order, newStatus) => {
    const orderId = order.id || order.order_number;

    if (!orderId || !newStatus || order.status === newStatus) return;

    setUpdatingOrderId(orderId);
    setStatusMessage("");
    setStatusError(false);

    try {
      const response = await fetch(
        `${API_URL}/orders/${encodeURIComponent(orderId)}/status`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
          body: JSON.stringify({ status: newStatus }),
        },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to update order status.");
      }

      setOrders((previousOrders) =>
        previousOrders.map((item) =>
          String(item.id || item.order_number) === String(orderId)
            ? { ...item, status: newStatus }
            : item,
        ),
      );

      setStatusMessage(
        `Order #${order.order_number || order.id} updated to ${newStatus}.`,
      );
    } catch (err) {
      console.error("Status update error:", err);
      setStatusError(true);
      setStatusMessage(err.message || "Status update failed.");
    } finally {
      setUpdatingOrderId(null);
    }
  };

  // DASHBOARD STATISTICS
  const totalRevenue = orders.reduce(
    (total, order) => total + Number(order.total || 0),
    0,
  );

  const uniqueCustomers = new Set(
    orders.map((order) => order.email?.toLowerCase()).filter(Boolean),
  ).size;

  const stats = [
    {
      title: "TOTAL REVENUE",
      value: `₹${totalRevenue.toLocaleString("en-IN")}`,
      icon: IndianRupee,
      description: "Total value of recorded orders",
    },
    {
      title: "TOTAL ORDERS",
      value: orders.length,
      icon: ShoppingBag,
      description: "Orders received by your store",
    },
    {
      title: "TOTAL PRODUCTS",
      value: products.length,
      icon: Package,
      description: "Handmade creations in your store",
    },
    {
      title: "UNIQUE CUSTOMERS",
      value: uniqueCustomers,
      icon: Users,
      description: "Customers identified by email",
    },
  ];

  // FORMAT PRICE
  const formatPrice = (price) =>
    `₹${Number(price || 0).toLocaleString("en-IN")}`;

  // FORMAT DATE
  const formatDate = (date) => {
    if (!date) return "-";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) return "-";

    return parsedDate.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  // STATUS COLORS
  const getStatusClass = (status) => {
    const value = String(status || "").toLowerCase();

    if (value.includes("delivered")) return "delivered";
    if (value.includes("shipped")) return "shipped";
    if (value.includes("processing")) return "processing";
    if (value.includes("cancelled")) return "cancelled";
    if (value.includes("pending")) return "pending";

    return "";
  };

  const recentOrders = [...orders]
    .sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0))
    .slice(0, 8);

  const latestProducts = [...products].slice(0, 4);

  return (
    <motion.main
      className="admin-dashboard"
      variants={containerVariants}
      initial="hidden"
      animate="visible"
    >
      {/* SIDEBAR */}
      <aside className="admin-sidebar">
        <div className="admin-menu-title">MAIN MENU</div>

        <a href="#overview" className="admin-menu-link active">
          <LayoutDashboard size={18} />
          Overview
        </a>

        <Link to="/admin/products" className="admin-menu-link">
          <Package size={18} />
          Products
        </Link>

        <a href="#orders" className="admin-menu-link">
          <ShoppingBag size={18} />
          Orders
        </a>

        <Link to="/" className="admin-menu-link">
          <Heart size={18} />
          View Store
        </Link>

        <div className="admin-sidebar-bottom">
          <span>THE COZY STITCH</span>
          <p>STITCHED WITH LOVE, ALWAYS</p>
        </div>
      </aside>

      {/* MAIN DASHBOARD */}
      <section className="admin-main" id="overview">
        {/* TOP BAR */}
        <motion.header className="admin-topbar" variants={itemVariants}>
          <div>
            <span>WELCOME BACK</span>
            <h1>
              Dashboard <i>Overview.</i>
            </h1>
          </div>

          <div className="admin-topbar-actions">
            <Link to="/" className="admin-store-btn">
              VIEW STORE
              <ArrowUpRight size={16} />
            </Link>
          </div>
        </motion.header>

        {/* INTRO */}
        <motion.div className="admin-intro" variants={itemVariants}>
          <div>
            <h2>Your handmade world at a glance.</h2>
            <p>Here's what's happening in your cozy little store.</p>
          </div>

          <span className="admin-date">
            {new Date().toLocaleDateString("en-IN", {
              day: "numeric",
              month: "long",
              year: "numeric",
            })}
          </span>
        </motion.div>

        {/* ERROR MESSAGE */}
        {error && (
          <motion.div
            className="admin-dashboard-error"
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <p>{error}</p>
            <button onClick={() => fetchDashboardData()}>TRY AGAIN</button>
          </motion.div>
        )}

        {/* STATISTICS */}
        <motion.div className="admin-stats" variants={itemVariants}>
          {stats.map((stat) => {
            const Icon = stat.icon;

            return (
              <motion.div
                className="admin-stat-card"
                key={stat.title}
                variants={itemVariants}
                whileHover={{ y: -7, scale: 1.02 }}
              >
                <div className="admin-stat-top">
                  <span>{stat.title}</span>
                  <Icon size={20} />
                </div>

                <h3>{loading ? "..." : stat.value}</h3>
                <p className="admin-stat-description">{stat.description}</p>
              </motion.div>
            );
          })}
        </motion.div>

        {/* RECENT ORDERS */}
        <motion.div
          className="admin-section-heading"
          id="orders"
          variants={itemVariants}
        >
          <div>
            <span>STORE ACTIVITY</span>
            <h2>Recent Orders</h2>
          </div>

          <Link to="/orders" className="admin-view-all">
            VIEW ORDER HISTORY
            <ArrowUpRight size={15} />
          </Link>
        </motion.div>

        {/* STATUS UPDATE MESSAGE */}
        {statusMessage && (
          <motion.div
            className={`admin-status-message ${statusError ? "error" : ""}`}
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
          >
            {statusError ? (
              <AlertCircle size={17} />
            ) : (
              <CheckCircle size={17} />
            )}

            {statusMessage}
          </motion.div>
        )}

        {/* ORDERS TABLE */}
        <motion.div className="admin-orders-table" variants={itemVariants}>
          {loading ? (
            <div className="admin-empty">
              <Clock size={30} />
              <h3>Loading orders...</h3>
              <p>Fetching your latest store activity.</p>
            </div>
          ) : recentOrders.length === 0 ? (
            <div className="admin-empty">
              <ShoppingBag size={30} />
              <h3>No orders yet</h3>
              <p>Your customer orders will appear here.</p>
            </div>
          ) : (
            <div className="admin-table-scroll">
              <table>
                <thead>
                  <tr>
                    <th>ORDER ID</th>
                    <th>CUSTOMER</th>
                    <th>DATE</th>
                    <th>AMOUNT</th>
                    <th>PAYMENT</th>
                    <th>ORDER STATUS</th>
                    <th>UPDATE STATUS</th>
                  </tr>
                </thead>

                <tbody>
                  {recentOrders.map((order) => {
                    const orderId = order.id || order.order_number;

                    return (
                      <motion.tr
                        key={orderId}
                        initial={{ opacity: 0, x: -15 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ duration: 0.4 }}
                      >
                        {/* ORDER ID */}
                        <td>#{order.order_number || order.id}</td>

                        {/* CUSTOMER */}
                        <td>{order.full_name || "Customer"}</td>

                        {/* DATE */}
                        <td>{formatDate(order.created_at)}</td>

                        {/* AMOUNT */}
                        <td>
                          <strong>{formatPrice(order.total)}</strong>
                        </td>

                        {/* PAYMENT STATUS */}
                        <td>
                          <span
                            className={`admin-order-status ${
                              order.payment_status === "paid"
                                ? "delivered"
                                : "pending"
                            }`}
                          >
                            {order.payment_status === "paid"
                              ? "Payment Completed"
                              : order.payment_status === "failed"
                                ? "Payment Failed"
                                : order.payment_status === "expired"
                                  ? "Payment Expired"
                                  : "Payment Pending"}
                          </span>

                          <small
                            style={{
                              display: "block",
                              marginTop: "6px",
                              color: "#B9A6A8",
                              fontSize: "10px",
                            }}
                          >
                            {order.payment_method === "cod"
                              ? "Cash on Delivery"
                              : "Online Payment"}
                          </small>
                        </td>

                        {/* ORDER STATUS */}
                        <td>
                          <span
                            className={`admin-order-status ${getStatusClass(
                              order.status,
                            )}`}
                          >
                            {order.status || "Pending Payment"}
                          </span>
                        </td>

                        {/* UPDATE STATUS */}
                        <td>
                          <select
                            className={`admin-status-select ${getStatusClass(
                              order.status,
                            )}`}
                            value={order.status || "Pending Payment"}
                            disabled={updatingOrderId === orderId}
                            onChange={(event) =>
                              handleStatusChange(order, event.target.value)
                            }
                          >
                            {ORDER_STATUSES.map((status) => (
                              <option key={status} value={status}>
                                {status}
                              </option>
                            ))}
                          </select>

                          {updatingOrderId === orderId && (
                            <span className="admin-status-loading">
                              Saving...
                            </span>
                          )}
                        </td>
                      </motion.tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </motion.div>

        {/* LATEST PRODUCTS HEADING */}
        <motion.div
          className="admin-section-heading"
          id="products"
          variants={itemVariants}
        >
          <div>
            <span>YOUR HANDMADE COLLECTION</span>
            <h2>Latest Creations</h2>
          </div>

          <Link to="/admin/products" className="admin-add-btn">
            <Plus size={16} />
            ADD PRODUCT
          </Link>
        </motion.div>

        {/* LATEST PRODUCTS */}
        {loading ? (
          <div className="admin-product-loading">Loading your creations...</div>
        ) : latestProducts.length === 0 ? (
          <div className="admin-product-empty">
            <Package size={30} />
            <h3>Your collection is waiting.</h3>
            <p>Add your first handmade creation to get started.</p>
            <Link to="/admin/products">ADD YOUR FIRST PRODUCT</Link>
          </div>
        ) : (
          <motion.div
            className="admin-latest-products"
            variants={containerVariants}
          >
            {latestProducts.map((product, index) => {
              const image =
                product.image || product.image_url || product.product_image;

              return (
                <motion.article
                  className="admin-product-card"
                  key={product.id || product.name}
                  variants={itemVariants}
                  whileHover={{ y: -8 }}
                >
                  <div className="admin-product-image">
                    {image ? (
                      <img
                        src={image}
                        alt={product.name || "Handmade product"}
                      />
                    ) : (
                      <div className="admin-product-image-placeholder">
                        <Package size={35} />
                      </div>
                    )}

                    <span className="admin-product-number">0{index + 1}</span>
                  </div>

                  <div className="admin-product-card-info">
                    <span className="admin-product-category">
                      {product.category || "HANDMADE"}
                    </span>

                    <h3>{product.name || "Untitled Creation"}</h3>

                    <div className="admin-product-card-bottom">
                      <strong>{formatPrice(product.price)}</strong>

                      <span>
                        {product.stock !== undefined && product.stock !== null
                          ? `${product.stock} in stock`
                          : "Stock not specified"}
                      </span>
                    </div>
                  </div>
                </motion.article>
              );
            })}
          </motion.div>
        )}

        {/* INVENTORY INFORMATION */}
        <motion.div
          className="admin-product-info"
          variants={itemVariants}
          whileHover={{ y: -4 }}
        >
          <Package size={25} />

          <div>
            <strong>
              {loading
                ? "Loading products..."
                : `${products.length} creations in your collection`}
            </strong>

            <p>Manage your crochet creations, prices and availability.</p>
          </div>

          <Link to="/admin/products">
            MANAGE
            <ArrowUpRight size={15} />
          </Link>
        </motion.div>

        {/* FOOTER */}
        <footer className="admin-dashboard-footer">
          MADE WITH LOVE, STITCH BY STITCH <Heart size={13} />
        </footer>
      </section>
    </motion.main>
  );
}

export default AdminDashboard;
