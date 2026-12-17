import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  Heart,
  LayoutDashboard,
  ShoppingBag,
  Package,
  Boxes,
  ArrowUpRight,
  Search,
  RefreshCw,
  Truck,
  Eye,
  ChevronDown,
  ChevronUp,
  MapPin,
  User,
  Mail,
  Phone,
  CalendarDays,
  CreditCard,
  CheckCircle,
  AlertCircle,
  X,
  Clock,
  RotateCcw,
  PackageCheck,
} from "lucide-react";

import AdminMobileNav from "../pages/AdminMobileNav";
import { API_BASE_URL } from "../config/api";
import "../styles/AdminDashboard.css";
import "../styles/AdminOrders.css";

const ORDER_STATUSES = [
  "Pending Payment",
  "Processing",
  "Shipped",
  "Out for Delivery",
  "Cancelled",
];

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.07 },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 16 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.4, ease: [0.22, 1, 0.36, 1] },
  },
};

const getToken = () =>
  localStorage.getItem("token") ||
  localStorage.getItem("authToken") ||
  localStorage.getItem("TheCozyStitchToken");

const getOrderId = (order) => order?.id;
const getImageUrl = (image) => {
  if (!image || typeof image !== "string") return "";
  if (/^(https?:\/\/|data:|blob:)/i.test(image)) return image;

  const backendUrl = API_BASE_URL.replace(/\/api\/?$/, "");
  return `${backendUrl}${image.startsWith("/") ? "" : "/"}${image}`;
};

function AdminOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [paymentFilter, setPaymentFilter] = useState("all");
  const [expandedOrder, setExpandedOrder] = useState(null);

  const [updatingOrderId, setUpdatingOrderId] = useState(null);
  const [deliveryOtps, setDeliveryOtps] = useState({});
  const [pickupOtps, setPickupOtps] = useState({});
  const [otpLoading, setOtpLoading] = useState(null);

  const [message, setMessage] = useState("");
  const [messageError, setMessageError] = useState(false);

  const authHeaders = useCallback(
    (json = false) => ({
      Authorization: `Bearer ${getToken()}`,
      ...(json ? { "Content-Type": "application/json" } : {}),
    }),
    [],
  );

  const readResponse = async (response, fallbackMessage) => {
    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(data.message || fallbackMessage);
    }

    return data;
  };

  const fetchOrders = useCallback(async (showLoader = true) => {
    if (showLoader) setLoading(true);
    else setRefreshing(true);

    try {
      const token = getToken();

      if (!token) {
        throw new Error("Your login session has expired. Please log in again.");
      }

      const response = await fetch(`${API_BASE_URL}/orders`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await readResponse(response, "Unable to fetch orders.");

      setOrders(Array.isArray(data) ? data : []);
      setError("");
    } catch (err) {
      console.error("Admin orders error:", err);
      setError(err.message || "Unable to load orders.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      fetchOrders();
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, [fetchOrders]);

  const showMessage = (text, isError = false) => {
    setMessage(text);
    setMessageError(isError);
  };

  const formatPrice = (value) =>
    `₹${Number(value || 0).toLocaleString("en-IN", {
      maximumFractionDigits: 2,
    })}`;

  const formatDate = (value, includeTime = false) => {
    if (!value) return "-";

    const date = new Date(String(value).replace(" ", "T"));

    if (Number.isNaN(date.getTime())) return "-";

    return date.toLocaleString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
      ...(includeTime ? { hour: "numeric", minute: "2-digit" } : {}),
    });
  };

  const getStatusClass = (status) => {
    const value = String(status || "").toLowerCase();

    if (value.includes("delivered") || value.includes("picked up")) {
      return "delivered";
    }

    if (value.includes("shipped") || value.includes("out for delivery")) {
      return "shipped";
    }

    if (value.includes("processing") || value.includes("approved")) {
      return "processing";
    }

    if (value.includes("cancelled") || value.includes("rejected")) {
      return "cancelled";
    }

    if (value.includes("pending") || value.includes("requested")) {
      return "pending";
    }

    return "";
  };

  const handleStatusChange = async (order, newStatus) => {
    const orderId = getOrderId(order);

    if (!orderId || !newStatus || order.status === newStatus) return;

    setUpdatingOrderId(orderId);
    setMessage("");

    try {
      const response = await fetch(
        `${API_BASE_URL}/orders/${encodeURIComponent(orderId)}/status`,
        {
          method: "PATCH",
          headers: authHeaders(true),
          body: JSON.stringify({ status: newStatus }),
        },
      );

      await readResponse(response, "Unable to update order status.");

      setOrders((previous) =>
        previous.map((item) =>
          String(item.id) === String(orderId)
            ? { ...item, status: newStatus }
            : item,
        ),
      );

      showMessage(
        `Order #${order.order_number || orderId} updated to ${newStatus}.`,
      );
    } catch (err) {
      showMessage(err.message || "Order status update failed.", true);
    } finally {
      setUpdatingOrderId(null);
    }
  };

  const handleDeliveryOtp = async (order) => {
    const orderId = getOrderId(order);
    const otp = deliveryOtps[orderId]?.trim();

    if (!/^\d{6}$/.test(otp || "")) {
      showMessage("Please enter a valid 6-digit delivery OTP.", true);
      return;
    }

    setOtpLoading(`delivery-${orderId}`);
    setMessage("");

    try {
      const response = await fetch(
        `${API_BASE_URL}/orders/${encodeURIComponent(orderId)}/verify-delivery-otp`,
        {
          method: "POST",
          headers: authHeaders(true),
          body: JSON.stringify({ otp }),
        },
      );

      await readResponse(response, "Delivery OTP verification failed.");

      setOrders((previous) =>
        previous.map((item) =>
          String(item.id) === String(orderId)
            ? { ...item, status: "Delivered" }
            : item,
        ),
      );

      setDeliveryOtps((previous) => ({
        ...previous,
        [orderId]: "",
      }));

      showMessage("Delivery verified. Order marked as Delivered.");
    } catch (err) {
      showMessage(err.message || "Unable to verify delivery OTP.", true);
    } finally {
      setOtpLoading(null);
    }
  };

  const handleReturnStatus = async (returnId, newStatus) => {
    setOtpLoading(`return-${returnId}`);
    setMessage("");

    try {
      const response = await fetch(
        `${API_BASE_URL}/orders/returns/${encodeURIComponent(returnId)}/status`,
        {
          method: "PATCH",
          headers: authHeaders(true),
          body: JSON.stringify({ status: newStatus }),
        },
      );

      await readResponse(response, "Unable to update return request.");

      setOrders((previous) =>
        previous.map((order) => ({
          ...order,
          returns: (order.returns || []).map((item) =>
            String(item.id) === String(returnId)
              ? { ...item, status: newStatus }
              : item,
          ),
        })),
      );

      showMessage(
        newStatus === "Approved"
          ? "Return approved. The pickup OTP email should be sent to the customer."
          : "Return request rejected.",
      );
    } catch (err) {
      showMessage(err.message || "Unable to update return request.", true);
    } finally {
      setOtpLoading(null);
    }
  };

  const handlePickupOtp = async (returnId) => {
    const otp = pickupOtps[returnId]?.trim();

    if (!/^\d{6}$/.test(otp || "")) {
      showMessage("Please enter a valid 6-digit pickup OTP.", true);
      return;
    }

    setOtpLoading(`pickup-${returnId}`);
    setMessage("");

    try {
      const response = await fetch(
        `${API_BASE_URL}/orders/returns/${encodeURIComponent(returnId)}/verify-otp`,
        {
          method: "POST",
          headers: authHeaders(true),
          body: JSON.stringify({ otp }),
        },
      );

      await readResponse(response, "Pickup OTP verification failed.");

      setOrders((previous) =>
        previous.map((order) => ({
          ...order,
          returns: (order.returns || []).map((item) =>
            String(item.id) === String(returnId)
              ? { ...item, status: "Picked Up" }
              : item,
          ),
        })),
      );

      setPickupOtps((previous) => ({
        ...previous,
        [returnId]: "",
      }));

      showMessage("Return pickup verified successfully.");
    } catch (err) {
      showMessage(err.message || "Unable to verify pickup OTP.", true);
    } finally {
      setOtpLoading(null);
    }
  };

  const filteredOrders = useMemo(() => {
    const search = searchTerm.trim().toLowerCase();

    return [...orders]
      .filter((order) => {
        const matchesSearch =
          !search ||
          [
            order.order_number,
            order.id,
            order.full_name,
            order.customer_name,
            order.email,
            order.phone,
            order.status,
          ]
            .filter(Boolean)
            .some((value) => String(value).toLowerCase().includes(search));

        const matchesStatus =
          statusFilter === "all" ||
          String(order.status || "").toLowerCase() ===
            statusFilter.toLowerCase();

        const matchesPayment =
          paymentFilter === "all" ||
          String(order.payment_status || "").toLowerCase() ===
            paymentFilter.toLowerCase();

        return matchesSearch && matchesStatus && matchesPayment;
      })
      .sort(
        (a, b) =>
          new Date(String(b.created_at || "").replace(" ", "T")).getTime() -
          new Date(String(a.created_at || "").replace(" ", "T")).getTime(),
      );
  }, [orders, searchTerm, statusFilter, paymentFilter]);

  const returnRequests = useMemo(
    () =>
      orders.flatMap((order) =>
        (order.returns || []).map((returnItem) => ({
          ...returnItem,
          order,
        })),
      ),
    [orders],
  );

  const stats = useMemo(
    () => [
      {
        label: "All Orders",
        value: orders.length,
        icon: ShoppingBag,
        className: "rose",
      },
      {
        label: "Processing",
        value: orders.filter((order) => order.status === "Processing").length,
        icon: Clock,
        className: "purple",
      },
      {
        label: "Out for Delivery",
        value: orders.filter((order) => order.status === "Out for Delivery")
          .length,
        icon: Truck,
        className: "peach",
      },
      {
        label: "Return Requests",
        value: returnRequests.filter((item) => item.status === "Requested")
          .length,
        icon: RotateCcw,
        className: "green",
      },
    ],
    [orders, returnRequests],
  );

  const getOrderItems = (order) =>
    Array.isArray(order.items) ? order.items : [];

  const getCustomerName = (order) =>
    order.full_name || order.customer_name || order.name || "Customer";

  const getPaymentMethod = (order) =>
    order.payment_method || order.paymentMethod || "Not specified";

  return (
    <motion.main
      className="admin-dashboard admin-orders-page"
      variants={containerVariants}
      initial="hidden"
      animate="visible"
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

          <Link to="/admin/orders" className="active">
            <ShoppingBag size={18} />
            <span>Orders</span>
          </Link>

          <Link to="/admin/products">
            <Package size={18} />
            <span>Products</span>
          </Link>

          <Link to="/admin/inventory">
            <Boxes size={18} />
            <span>Inventory</span>
          </Link>
          <Link to="/admin/custom-orders">
            <Package size={18} />
            <span>Custom Orders</span>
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

      <AdminMobileNav active="orders" />
      {/* MAIN CONTENT */}
      <section className="admin-main admin-orders-main">
        <motion.header className="admin-topbar" variants={itemVariants}>
          <div className="admin-page-heading">
            <span className="admin-eyebrow">
              THE COZY STITCH / ORDER MANAGEMENT
            </span>
            <h1>
              Manage Orders <span>♡</span>
            </h1>
            <p>Track purchases, update deliveries and manage returns.</p>
          </div>

          <div className="admin-topbar-actions">
            <Link to="/" className="admin-store-btn">
              <Eye size={16} />
              <span>View Store</span>
            </Link>

            <button
              type="button"
              className="admin-refresh-btn"
              onClick={() => fetchOrders(false)}
              disabled={refreshing}
            >
              <RefreshCw size={15} className={refreshing ? "spinning" : ""} />
              <span>{refreshing ? "Refreshing" : "Refresh"}</span>
            </button>
          </div>
        </motion.header>

        {error && (
          <motion.div
            className="admin-dashboard-error"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <AlertCircle size={18} />
            <p>{error}</p>
            <button type="button" onClick={() => fetchOrders()}>
              Try again
            </button>
          </motion.div>
        )}

        {message && (
          <motion.div
            className={`admin-status-message ${messageError ? "error" : ""}`}
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
          >
            {messageError ? (
              <AlertCircle size={16} />
            ) : (
              <CheckCircle size={16} />
            )}
            <span>{message}</span>
            <button
              type="button"
              onClick={() => setMessage("")}
              aria-label="Dismiss message"
            >
              <X size={15} />
            </button>
          </motion.div>
        )}

        {/* STAT CARDS */}
        <motion.section className="admin-stats" variants={itemVariants}>
          {stats.map((stat) => {
            const Icon = stat.icon;

            return (
              <motion.article
                className={`admin-stat-card ${stat.className}`}
                key={stat.label}
                whileHover={{ y: -4 }}
              >
                <div className="admin-stat-top">
                  <span>{stat.label}</span>
                  <span className="admin-stat-icon">
                    <Icon size={19} />
                  </span>
                </div>
                <h2>{loading ? "..." : stat.value}</h2>
                <p>
                  {stat.label === "All Orders"
                    ? "Orders received by your store"
                    : stat.label === "Processing"
                      ? "Orders being prepared"
                      : stat.label === "Out for Delivery"
                        ? "Awaiting delivery confirmation"
                        : "Waiting for your review"}
                </p>
              </motion.article>
            );
          })}
        </motion.section>

        {/* ORDERS TABLE */}
        <motion.section
          className="admin-panel admin-orders-management-panel"
          variants={itemVariants}
        >
          <div className="admin-panel-heading">
            <div>
              <span className="admin-eyebrow">CUSTOMER PURCHASES</span>
              <h2>All Orders</h2>
              <p className="admin-orders-subtitle">
                {filteredOrders.length} of {orders.length} orders shown
              </p>
            </div>
            <ShoppingBag size={21} />
          </div>

          <div className="admin-orders-filters">
            <label className="admin-search">
              <Search size={17} />
              <input
                type="search"
                placeholder="Search order, customer, email..."
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
              />
            </label>

            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              aria-label="Filter by order status"
            >
              <option value="all">All order statuses</option>
              {[...ORDER_STATUSES, "Delivered"].map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>

            <select
              value={paymentFilter}
              onChange={(event) => setPaymentFilter(event.target.value)}
              aria-label="Filter by payment status"
            >
              <option value="all">All payment statuses</option>
              <option value="paid">Paid</option>
              <option value="unpaid">Unpaid</option>
              <option value="pending">Pending</option>
              <option value="failed">Failed</option>
            </select>
          </div>

          {loading ? (
            <div className="admin-empty">
              <Clock size={25} />
              <p>Loading customer orders...</p>
            </div>
          ) : filteredOrders.length === 0 ? (
            <div className="admin-empty">
              <ShoppingBag size={27} />
              <p>
                {orders.length
                  ? "No orders match your filters."
                  : "Your customer orders will appear here."}
              </p>
            </div>
          ) : (
            <div className="admin-table-scroll">
              <table className="admin-orders-data-table">
                <thead>
                  <tr>
                    <th>Order</th>
                    <th>Customer</th>
                    <th>Date</th>
                    <th>Amount</th>
                    <th>Payment</th>
                    <th>Status</th>
                    <th>Details</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredOrders.map((order) => {
                    const orderId = getOrderId(order);
                    const isExpanded =
                      String(expandedOrder) === String(orderId);

                    return (
                      <tr key={orderId || order.order_number}>
                        <td>
                          <strong>#{order.order_number || orderId}</strong>
                        </td>

                        <td>
                          <span className="admin-customer-name">
                            {getCustomerName(order)}
                          </span>
                          <small>{order.email || "-"}</small>
                        </td>

                        <td>{formatDate(order.created_at)}</td>

                        <td>
                          <strong>{formatPrice(order.total)}</strong>
                        </td>

                        <td>
                          <span
                            className={`admin-order-status ${
                              String(order.payment_status).toLowerCase() ===
                              "paid"
                                ? "delivered"
                                : "pending"
                            }`}
                          >
                            {order.payment_status || "Unpaid"}
                          </span>
                        </td>

                        <td>
                          <span
                            className={`admin-order-status ${getStatusClass(order.status)}`}
                          >
                            {order.status || "Pending Payment"}
                          </span>
                        </td>

                        <td>
                          <button
                            type="button"
                            className="admin-order-expand-btn"
                            onClick={() =>
                              setExpandedOrder(isExpanded ? null : orderId)
                            }
                            aria-expanded={isExpanded}
                          >
                            {isExpanded ? (
                              <>
                                Hide <ChevronUp size={15} />
                              </>
                            ) : (
                              <>
                                View <ChevronDown size={15} />
                              </>
                            )}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </motion.section>

        {/* EXPANDED ORDER DETAILS */}
        <AnimatePresence>
          {filteredOrders
            .filter(
              (order) => String(getOrderId(order)) === String(expandedOrder),
            )
            .map((order) => {
              const orderId = getOrderId(order);
              const items = getOrderItems(order);
              const returns = order.returns || [];

              return (
                <motion.section
                  className="admin-panel admin-order-detail-panel"
                  key={orderId}
                  initial={{ opacity: 0, y: 14, height: 0 }}
                  animate={{ opacity: 1, y: 0, height: "auto" }}
                  exit={{ opacity: 0, y: 10, height: 0 }}
                  transition={{ duration: 0.3 }}
                >
                  <div className="admin-panel-heading">
                    <div>
                      <span className="admin-eyebrow">ORDER DETAILS</span>
                      <h2>Order #{order.order_number || orderId}</h2>
                    </div>
                    <button
                      type="button"
                      className="admin-order-close"
                      onClick={() => setExpandedOrder(null)}
                      aria-label="Close order details"
                    >
                      <X size={18} />
                    </button>
                  </div>

                  <div className="admin-order-detail-grid">
                    {/* CUSTOMER */}
                    <div className="admin-order-info-card">
                      <h3>
                        <User size={17} /> Customer information
                      </h3>
                      <p>{getCustomerName(order)}</p>
                      <p>
                        <Mail size={14} /> {order.email || "-"}
                      </p>
                      <p>
                        <Phone size={14} /> {order.phone || "-"}
                      </p>
                    </div>

                    {/* ADDRESS */}
                    <div className="admin-order-info-card">
                      <h3>
                        <MapPin size={17} /> Delivery address
                      </h3>
                      <p>{order.address || order.shipping_address || "-"}</p>
                      <p>
                        {[
                          order.city,
                          order.state,
                          order.pincode || order.postal_code,
                        ]
                          .filter(Boolean)
                          .join(", ") || "-"}
                      </p>
                      {order.delivery_date && (
                        <p>
                          <CalendarDays size={14} /> Requested delivery:{" "}
                          {formatDate(order.delivery_date)}
                        </p>
                      )}
                    </div>

                    {/* PAYMENT */}
                    <div className="admin-order-info-card">
                      <h3>
                        <CreditCard size={17} /> Payment information
                      </h3>
                      <p>
                        Method: <strong>{getPaymentMethod(order)}</strong>
                      </p>
                      <p>
                        Status:{" "}
                        <strong>{order.payment_status || "Unpaid"}</strong>
                      </p>
                      <p>
                        Subtotal: <strong>{formatPrice(order.subtotal)}</strong>
                      </p>
                      <p>
                        Savings: <strong>{formatPrice(order.savings)}</strong>
                      </p>
                      {order.coupon_code && <p>Coupon: {order.coupon_code}</p>}
                      <p className="admin-order-total-line">
                        Total: <strong>{formatPrice(order.total)}</strong>
                      </p>
                    </div>
                  </div>

                  {/* PRODUCTS */}
                  <div className="admin-order-items-section">
                    <h3>
                      <Package size={17} /> Ordered products
                    </h3>

                    {items.length === 0 ? (
                      <p className="admin-orders-muted">
                        No product details available for this order.
                      </p>
                    ) : (
                      <div className="admin-order-items-list">
                        {items.map((item) => (
                          <article
                            className="admin-order-item"
                            key={
                              item.id ||
                              `${item.product_id}-${item.product_name}`
                            }
                          >
                            <div className="admin-order-item-image">
                              {item.product_image || item.image ? (
                                <img
                                  src={getImageUrl(item.product_image || item.image)}
                                  alt={item.product_name || "Product"}
                                />
                              ) : (
                                <Package size={20} />
                              )}
                            </div>

                            <div className="admin-order-item-info">
                              <strong>
                                {item.product_name || item.name || "Product"}
                              </strong>
                              {item.color && <span>Color: {item.color}</span>}
                              <span>Quantity: {item.quantity || 1}</span>
                              {item.is_gift && (
                                <span className="admin-gift-label">
                                  Gift order
                                </span>
                              )}
                            </div>

                            <strong className="admin-order-item-price">
                              {formatPrice(
                                Number(item.price || 0) *
                                  Number(item.quantity || 1) +
                                  Number(item.gift_addon_price || 0),
                              )}
                            </strong>
                          </article>
                        ))}
                      </div>
                    )}

                    {order.message && (
                      <div className="admin-order-customer-message">
                        <strong>Customer note</strong>
                        <p>{order.message}</p>
                      </div>
                    )}
                  </div>

                  {/* STATUS MANAGEMENT */}
                  <div className="admin-order-action-section">
                    <div>
                      <h3>Update order status</h3>
                      <p className="admin-orders-muted">
                        Delivered orders must be confirmed using the delivery
                        OTP.
                      </p>
                    </div>

                    {order.status === "Delivered" ? (
                      <span className="admin-order-status delivered">
                        <CheckCircle size={14} /> Delivered
                      </span>
                    ) : (
                      <div className="admin-order-status-control">
                        <select
                          className={`admin-status-select ${getStatusClass(order.status)}`}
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
                          <small>Saving...</small>
                        )}
                      </div>
                    )}
                  </div>

                  {/* DELIVERY OTP */}
                  {order.status === "Out for Delivery" && (
                    <div className="admin-otp-section">
                      <div>
                        <h3>
                          <Truck size={17} /> Delivery verification
                        </h3>
                        <p>
                          Enter the OTP provided by the customer to confirm
                          delivery.
                        </p>
                      </div>

                      <div className="admin-otp-control">
                        <input
                          type="text"
                          inputMode="numeric"
                          autoComplete="one-time-code"
                          maxLength={6}
                          placeholder="6-digit delivery OTP"
                          value={deliveryOtps[orderId] || ""}
                          onChange={(event) =>
                            setDeliveryOtps((previous) => ({
                              ...previous,
                              [orderId]: event.target.value
                                .replace(/\D/g, "")
                                .slice(0, 6),
                            }))
                          }
                        />
                        <button
                          type="button"
                          disabled={otpLoading === `delivery-${orderId}`}
                          onClick={() => handleDeliveryOtp(order)}
                        >
                          {otpLoading === `delivery-${orderId}`
                            ? "Verifying..."
                            : "Verify Delivery"}
                        </button>
                      </div>
                    </div>
                  )}

                  {/* RETURNS */}
                  <div className="admin-order-returns-section">
                    <h3>
                      <RotateCcw size={17} /> Return requests
                    </h3>

                    {returns.length === 0 ? (
                      <p className="admin-orders-muted">
                        No return requests for this order.
                      </p>
                    ) : (
                      <div className="admin-return-list">
                        {returns.map((returnItem) => {
                          const returnedProduct = items.find(
                            (item) =>
                              String(item.id) ===
                              String(returnItem.order_item_id),
                          );

                          return (
                            <article
                              className="admin-return-card"
                              key={returnItem.id}
                            >
                              <div className="admin-return-details">
                                <strong>
                                  {returnedProduct?.product_name ||
                                    "Returned product"}
                                </strong>
                                <p>Return ID: #{returnItem.id}</p>
                                <p>Quantity: {returnItem.quantity}</p>
                                <p>Reason: {returnItem.reason || "-"}</p>
                                <p>
                                  Requested:{" "}
                                  {formatDate(returnItem.created_at, true)}
                                </p>
                                <span
                                  className={`admin-order-status ${getStatusClass(returnItem.status)}`}
                                >
                                  {returnItem.status || "Requested"}
                                </span>
                              </div>

                              {returnItem.status === "Requested" && (
                                <div className="admin-return-actions">
                                  <button
                                    type="button"
                                    disabled={
                                      otpLoading === `return-${returnItem.id}`
                                    }
                                    onClick={() =>
                                      handleReturnStatus(
                                        returnItem.id,
                                        "Approved",
                                      )
                                    }
                                  >
                                    {otpLoading === `return-${returnItem.id}`
                                      ? "Updating..."
                                      : "Approve"}
                                  </button>

                                  <button
                                    type="button"
                                    disabled={
                                      otpLoading === `return-${returnItem.id}`
                                    }
                                    onClick={() =>
                                      handleReturnStatus(
                                        returnItem.id,
                                        "Rejected",
                                      )
                                    }
                                  >
                                    Reject
                                  </button>
                                </div>
                              )}

                              {returnItem.status === "Approved" && (
                                <div className="admin-otp-control">
                                  <input
                                    type="text"
                                    inputMode="numeric"
                                    autoComplete="one-time-code"
                                    maxLength={6}
                                    placeholder="Pickup OTP"
                                    value={pickupOtps[returnItem.id] || ""}
                                    onChange={(event) =>
                                      setPickupOtps((previous) => ({
                                        ...previous,
                                        [returnItem.id]: event.target.value
                                          .replace(/\D/g, "")
                                          .slice(0, 6),
                                      }))
                                    }
                                  />

                                  <button
                                    type="button"
                                    disabled={
                                      otpLoading === `pickup-${returnItem.id}`
                                    }
                                    onClick={() =>
                                      handlePickupOtp(returnItem.id)
                                    }
                                  >
                                    {otpLoading === `pickup-${returnItem.id}`
                                      ? "Verifying..."
                                      : "Verify Pickup"}
                                  </button>
                                </div>
                              )}

                              {returnItem.status === "Picked Up" && (
                                <span className="admin-return-complete">
                                  <PackageCheck size={16} />
                                  Pickup verified
                                </span>
                              )}
                            </article>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </motion.section>
              );
            })}
        </AnimatePresence>

        {/* FOOTER */}
        <footer className="admin-dashboard-footer">
          <span>THE COZY STITCH</span>
          <span>
            MADE WITH LOVE, STITCH BY STITCH <Heart size={13} />
          </span>
        </footer>
      </section>
    </motion.main>
  );
}

export default AdminOrders;
