import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  motion,
  AnimatePresence,
  useMotionValue,
  animate,
} from "framer-motion";
import { io } from "socket.io-client";
import {
  Package,
  ShoppingBag,
  Users,
  IndianRupee,
  ArrowUpRight,
  Heart,
  Clock,
  CheckCircle,
  AlertCircle,
  Bell,
  X,
  CheckCheck,
  LayoutDashboard,
  Search,
  RefreshCw,
  Boxes,
  Truck,
  Eye,
  Plus,
} from "lucide-react";

import AdminMobileNav from "../pages/AdminMobileNav";
import { API_BASE_URL } from "../config/api";
import "../styles/AdminDashboard.css";

const ORDER_STATUSES = [
  "Pending Payment",
  "Processing",
  "Shipped",
  "Out for Delivery",
  "Cancelled",
];

const SOCKET_URL = new URL(API_BASE_URL, window.location.origin).origin;

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.08 },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 18 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.45, ease: [0.22, 1, 0.36, 1] },
  },
};

function AnimatedNumber({ value, prefix = "" }) {
  const motionValue = useMotionValue(0);

  const [displayValue, setDisplayValue] = useState("0");

  useEffect(() => {
    const controls = animate(motionValue, Number(value) || 0, {
      duration: 1.2,
      ease: "easeOut",
      onUpdate: (latest) => {
        setDisplayValue(Math.round(latest).toLocaleString("en-IN"));
      },
    });

    return () => controls.stop();
  }, [value, motionValue]);

  return (
    <span>
      {prefix}
      {displayValue}
    </span>
  );
}

function AdminDashboard() {
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [analyticsPeriod, setAnalyticsPeriod] = useState("7");

  const [updatingOrderId, setUpdatingOrderId] = useState(null);
  const [statusMessage, setStatusMessage] = useState("");
  const [statusError, setStatusError] = useState(false);
  const [deliveryOtps, setDeliveryOtps] = useState({});
  const [pickupOtps, setPickupOtps] = useState({});
  const [otpLoading, setOtpLoading] = useState(null);

  const [notifications, setNotifications] = useState([]);
  const [notificationOpen, setNotificationOpen] = useState(false);
  const [notificationLoading, setNotificationLoading] = useState(() =>
    Boolean(localStorage.getItem("token")),
  );
  const [notificationError, setNotificationError] = useState("");

  const [searchTerm, setSearchTerm] = useState("");

  const unreadCount = notifications.filter(
    (notification) => !Number(notification.is_read),
  ).length;

  //*FETCH DASHBOARD DATA
  const fetchDashboardData = async (showLoading = true) => {
    if (showLoading) setLoading(true);

    try {
      const authToken = localStorage.getItem("token");

      if (!authToken) {
        throw new Error("Please log in again.");
      }

      const [productsResponse, ordersResponse] = await Promise.all([
        fetch(`${API_BASE_URL}/products`),
        fetch(`${API_BASE_URL}/orders`, {
          headers: {
            Authorization: `Bearer ${authToken}`,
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

  //*FETCH NOTIFICATIONS
  const fetchNotifications = async (authToken) => {
    try {
      const response = await fetch(`${API_BASE_URL}/notifications`, {
        headers: {
          Authorization: `Bearer ${authToken}`,
        },
      });

      if (!response.ok) {
        throw new Error("Unable to fetch notifications.");
      }

      const data = await response.json();
      setNotifications(Array.isArray(data) ? data : []);
      setNotificationError("");
    } catch (err) {
      console.error("Notification fetch error:", err);
      setNotificationError(err.message || "Unable to load notifications.");
    } finally {
      setNotificationLoading(false);
    }
  };

  useEffect(() => {
    const timerId = setTimeout(() => fetchDashboardData(), 0);
    return () => clearTimeout(timerId);
  }, []);

  //*REAL-TIME NOTIFICATIONS
  useEffect(() => {
    const authToken = localStorage.getItem("token");
    if (!authToken) return;

    const timerId = setTimeout(() => {
      fetchNotifications(authToken);
    }, 0);

    const socket = io(SOCKET_URL, {
      auth: { token: authToken },
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
    });

    socket.on("new_notification", (notification) => {
      if (!notification?.id) return;

      fetchNotifications(authToken);

      if (
        notification.type === "new_order" ||
        notification.type === "order_cancelled"
      ) {
        fetchDashboardData(false);
      }
    });

    socket.on("connect_error", (err) => {
      console.error("SOCKET ERROR:", err.message);
    });

    return () => {
      clearTimeout(timerId);
      socket.disconnect();
    };
  }, []);

  //*MARK ONE NOTIFICATION AS READ
  const markNotificationRead = async (notificationId) => {
    const notification = notifications.find(
      (item) => String(item.id) === String(notificationId),
    );

    if (!notification || Number(notification.is_read)) return;

    try {
      const response = await fetch(
        `${API_BASE_URL}/notifications/${notificationId}/read`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
        },
      );

      if (!response.ok) {
        throw new Error("Unable to mark notification as read.");
      }

      setNotifications((previous) =>
        previous.map((item) =>
          String(item.id) === String(notificationId)
            ? { ...item, is_read: 1 }
            : item,
        ),
      );
    } catch (err) {
      console.error("Mark notification read error:", err);
    }
  };

  //*MARK ALL NOTIFICATIONS AS READ
  const markAllNotificationsRead = async () => {
    if (!unreadCount) return;

    try {
      const response = await fetch(`${API_BASE_URL}/notifications/read-all`, {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
      });

      if (!response.ok) {
        throw new Error("Unable to mark notifications as read.");
      }

      setNotifications((previous) =>
        previous.map((item) => ({ ...item, is_read: 1 })),
      );
    } catch (err) {
      console.error("Mark all notifications read error:", err);
    }
  };

  //*UPDATE ORDER STATUS
  const handleStatusChange = async (order, newStatus) => {
    const orderId = order.id || order.order_number;

    if (!orderId || !newStatus || order.status === newStatus) return;

    setUpdatingOrderId(orderId);
    setStatusMessage("");
    setStatusError(false);

    try {
      const response = await fetch(
        `${API_BASE_URL}/orders/${encodeURIComponent(orderId)}/status`,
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

      setOrders((previous) =>
        previous.map((item) =>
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

  //*VERIFY DELIVERY OTP
  const handleDeliveryOtp = async (order) => {
    const orderId = order.id;
    const otp = deliveryOtps[orderId]?.trim();

    if (!/^\d{6}$/.test(otp || "")) {
      setStatusError(true);
      setStatusMessage("Please enter a valid 6-digit delivery OTP.");
      return;
    }

    setOtpLoading(`delivery-${orderId}`);
    setStatusMessage("");
    setStatusError(false);

    try {
      const response = await fetch(
        `${API_BASE_URL}/orders/${encodeURIComponent(orderId)}/verify-delivery-otp`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
          body: JSON.stringify({ otp }),
        },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Delivery OTP verification failed.");
      }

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

      setStatusMessage(
        "Delivery verified successfully. Order marked Delivered.",
      );
    } catch (err) {
      setStatusError(true);
      setStatusMessage(err.message || "Unable to verify delivery OTP.");
    } finally {
      setOtpLoading(null);
    }
  };

  //*APPROVE OR REJECT RETURN
  const handleReturnStatus = async (returnId, newStatus) => {
    setOtpLoading(`return-${returnId}`);
    setStatusMessage("");
    setStatusError(false);

    try {
      const response = await fetch(
        `${API_BASE_URL}/orders/returns/${returnId}/status`,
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
        throw new Error(data.message || "Unable to update return request.");
      }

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

      setStatusMessage(
        newStatus === "Approved"
          ? "Return approved. Pickup OTP email sent to the customer."
          : "Return request rejected.",
      );
    } catch (err) {
      setStatusError(true);
      setStatusMessage(err.message || "Unable to update return.");
    } finally {
      setOtpLoading(null);
    }
  };

  //*VERIFY RETURN PICKUP OTP
  const handlePickupOtp = async (returnId) => {
    const otp = pickupOtps[returnId]?.trim();

    if (!/^\d{6}$/.test(otp || "")) {
      setStatusError(true);
      setStatusMessage("Please enter a valid 6-digit pickup OTP.");
      return;
    }

    setOtpLoading(`pickup-${returnId}`);
    setStatusMessage("");
    setStatusError(false);

    try {
      const response = await fetch(
        `${API_BASE_URL}/orders/returns/${returnId}/verify-otp`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
          body: JSON.stringify({ otp }),
        },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Pickup OTP verification failed.");
      }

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

      setStatusMessage("Return pickup verified successfully.");
    } catch (err) {
      setStatusError(true);
      setStatusMessage(err.message || "Unable to verify pickup OTP.");
    } finally {
      setOtpLoading(null);
    }
  };

  //*FORMATTERS
  const formatPrice = (price) =>
    `₹${Number(price || 0).toLocaleString("en-IN")}`;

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

  const formatNotificationDate = (date) => {
    if (!date) return "";

    const parsedDate = new Date(date);
    if (Number.isNaN(parsedDate.getTime())) return "";

    return parsedDate.toLocaleString("en-IN", {
      day: "numeric",
      month: "short",
      hour: "numeric",
      minute: "2-digit",
    });
  };

  const getStatusClass = (status) => {
    const value = String(status || "").toLowerCase();

    if (value.includes("delivered")) return "delivered";
    if (value.includes("shipped")) return "shipped";
    if (value.includes("out for delivery")) return "shipped";
    if (["requested", "approved"].includes(value)) return "processing";
    if (value.includes("picked up")) return "delivered";
    if (value.includes("rejected")) return "cancelled";
    if (value.includes("processing")) return "processing";
    if (value.includes("cancelled")) return "cancelled";
    if (value.includes("pending")) return "pending";

    return "";
  };

  //*DASHBOARD STATISTICS
  const paidOrders = useMemo(
    () =>
      orders.filter(
        (order) =>
          String(order.payment_status || "").toLowerCase() === "paid" &&
          String(order.status || "").toLowerCase() !== "cancelled",
      ),
    [orders],
  );

  const totalRevenue = paidOrders.reduce(
    (total, order) => total + Number(order.total || 0),
    0,
  );
  //*ANALYTICS DATA
  const analyticsData = (() => {
    const today = new Date();
    today.setHours(23, 59, 59, 999);

    const period = Number(analyticsPeriod);
    let data = [];

    const validOrders = paidOrders.filter((order) => {
      const orderDate = new Date(
        String(order.created_at || "").replace(" ", "T"),
      );

      return !Number.isNaN(orderDate.getTime()) && orderDate <= today;
    });

    if (period === 7 || period === 30) {
      const days = period === 7 ? 7 : 30;

      data = Array.from({ length: days }, (_, index) => {
        const date = new Date(today);
        date.setDate(today.getDate() - (days - 1 - index));
        date.setHours(0, 0, 0, 0);

        return {
          date,
          label:
            period === 7
              ? date.toLocaleDateString("en-IN", { weekday: "short" })
              : date.toLocaleDateString("en-IN", {
                  day: "numeric",
                  month: "short",
                }),
          revenue: 0,
          orders: 0,
        };
      });

      validOrders.forEach((order) => {
        const orderDate = new Date(String(order.created_at).replace(" ", "T"));

        const matchingDay = data.find((item) => {
          return (
            item.date.getDate() === orderDate.getDate() &&
            item.date.getMonth() === orderDate.getMonth() &&
            item.date.getFullYear() === orderDate.getFullYear()
          );
        });

        if (matchingDay) {
          matchingDay.revenue += Number(order.total || 0);
          matchingDay.orders += 1;
        }
      });
    } else {
      data = Array.from({ length: 12 }, (_, index) => {
        const date = new Date(
          today.getFullYear(),
          today.getMonth() - 11 + index,
          1,
        );

        return {
          date,
          label: date.toLocaleDateString("en-IN", { month: "short" }),
          revenue: 0,
          orders: 0,
        };
      });

      validOrders.forEach((order) => {
        const orderDate = new Date(String(order.created_at).replace(" ", "T"));

        const matchingMonth = data.find(
          (item) =>
            item.date.getMonth() === orderDate.getMonth() &&
            item.date.getFullYear() === orderDate.getFullYear(),
        );

        if (matchingMonth) {
          matchingMonth.revenue += Number(order.total || 0);
          matchingMonth.orders += 1;
        }
      });
    }

    const revenue = data.reduce((sum, item) => sum + item.revenue, 0);
    const orderCount = data.reduce((sum, item) => sum + item.orders, 0);

    const maxRevenue = Math.max(...data.map((item) => item.revenue), 0);
    const chartMax = maxRevenue === 0 ? 100 : maxRevenue * 1.2;

    const points = data.map((item, index) => ({
      ...item,
      x: data.length === 1 ? 350 : 15 + (index * 670) / (data.length - 1),
      y: 170 - (item.revenue / chartMax) * 145,
    }));

    const linePath = points
      .map((point, index) => `${index === 0 ? "M" : "L"} ${point.x} ${point.y}`)
      .join(" ");

    const areaPath = points.length
      ? `${linePath} L ${points[points.length - 1].x} 180 L ${points[0].x} 180 Z`
      : "";

    return {
      data,
      points,
      linePath,
      areaPath,
      revenue,
      orderCount,
      averageOrder: orderCount ? revenue / orderCount : 0,
      maxRevenue,
    };
  })();
  const uniqueCustomers = new Set(
    orders.map((order) => order.email?.toLowerCase()).filter(Boolean),
  ).size;

  const pendingPaymentOrders = orders.filter(
    (order) => String(order.status || "").toLowerCase() === "pending payment",
  ).length;

  const processingOrders = orders.filter(
    (order) => String(order.status || "").toLowerCase() === "processing",
  ).length;

  const pendingOrders = pendingPaymentOrders + processingOrders;

  const deliveredOrders = orders.filter(
    (order) => String(order.status || "").toLowerCase() === "delivered",
  ).length;

  const shippedOrders = orders.filter(
    (order) => String(order.status || "").toLowerCase() === "shipped",
  ).length;

  const outForDeliveryOrders = orders.filter(
    (order) => String(order.status || "").toLowerCase() === "out for delivery",
  ).length;

  const cancelledOrders = orders.filter(
    (order) => String(order.status || "").toLowerCase() === "cancelled",
  ).length;

  const productsWithStock = products.filter(
    (product) =>
      product.stock !== undefined &&
      product.stock !== null &&
      Number.isFinite(Number(product.stock)),
  );

  const outOfStockProducts = productsWithStock.filter(
    (product) => Number(product.stock) <= 0,
  );

  const lowStockProducts = productsWithStock.filter(
    (product) => Number(product.stock) > 0 && Number(product.stock) <= 5,
  );

  const stats = [
    {
      title: "Total Revenue",
      value: formatPrice(totalRevenue),
      note: "From successfully paid orders",
      icon: IndianRupee,
      color: "rose",
    },
    {
      title: "Total Orders",
      value: orders.length.toLocaleString("en-IN"),
      note: `${pendingOrders} need attention`,
      icon: ShoppingBag,
      color: "purple",
    },
    {
      title: "Total Products",
      value: products.length.toLocaleString("en-IN"),
      note: `${outOfStockProducts.length} currently out of stock`,
      icon: Package,
      color: "peach",
    },
    {
      title: "Unique Customers",
      value: uniqueCustomers.toLocaleString("en-IN"),
      note: "Based on customer email addresses",
      icon: Users,
      color: "green",
    },
  ];

  //*RECENT ORDERS
  const recentOrders = useMemo(
    () =>
      [...orders]
        .sort(
          (a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0),
        )
        .slice(0, 6),
    [orders],
  );

  //*FILTER ORDERS USING HEADER SEARCH
  const filteredOrders = recentOrders.filter((order) => {
    const search = searchTerm.toLowerCase().trim();

    if (!search) return true;

    return [
      order.order_number,
      order.id,
      order.full_name,
      order.email,
      order.status,
    ]
      .filter(Boolean)
      .some((value) => String(value).toLowerCase().includes(search));
  });

  //*LATEST PRODUCTS
  const latestProducts = useMemo(
    () =>
      [...products]
        .sort(
          (a, b) =>
            new Date(b.created_at || 0).getTime() -
            new Date(a.created_at || 0).getTime(),
        )
        .slice(0, 4),
    [products],
  );
  const orderStatusItems = [
    {
      label: "Pending Payment",
      value: pendingPaymentOrders,
      className: "pending",
    },
    {
      label: "Processing",
      value: processingOrders,
      className: "processing",
    },
    {
      label: "Shipped",
      value: shippedOrders,
      className: "shipped",
    },
    {
      label: "Out for Delivery",
      value: outForDeliveryOrders,
      className: "shipped",
    },
    {
      label: "Delivered",
      value: deliveredOrders,
      className: "delivered",
    },
    {
      label: "Cancelled",
      value: cancelledOrders,
      className: "cancelled",
    },
  ];

  const totalStatusOrders = orderStatusItems.reduce(
    (sum, item) => sum + item.value,
    0,
  );

  return (
    <motion.main
      className="admin-dashboard"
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
          <Link to="/admin" className="active">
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

      <AdminMobileNav active="overview" />
      {/* MAIN CONTENT */}
      <section className="admin-main" id="overview">
        {/* TOP BAR */}
        <motion.header className="admin-topbar" variants={itemVariants}>
          <div className="admin-page-heading">
            <span className="admin-eyebrow">THE COZY STITCH / OVERVIEW</span>
            <h1>
              Good day, Admin <span>♡</span>
            </h1>
            <p>Here's what's happening with your store today.</p>
          </div>

          <div className="admin-topbar-actions">
            <label className="admin-search">
              <Search size={17} />
              <input
                type="search"
                placeholder="Search orders..."
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
              />
            </label>

            <div className="admin-notification-wrapper">
              <button
                type="button"
                className={`admin-notification-btn ${
                  notificationOpen ? "active" : ""
                }`}
                onClick={() => setNotificationOpen((previous) => !previous)}
                aria-label={`Notifications, ${unreadCount} unread`}
                aria-expanded={notificationOpen}
              >
                <Bell size={19} />
                {unreadCount > 0 && (
                  <span className="admin-notification-count">
                    {unreadCount > 99 ? "99+" : unreadCount}
                  </span>
                )}
              </button>

              <AnimatePresence>
                {notificationOpen && (
                  <motion.div
                    className="admin-notification-dropdown"
                    initial={{ opacity: 0, y: 12, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 8, scale: 0.97 }}
                    transition={{ duration: 0.2 }}
                  >
                    <div className="admin-notification-header">
                      <div>
                        <h3>Notifications</h3>
                        <p>
                          {unreadCount > 0
                            ? `${unreadCount} unread notification${unreadCount === 1 ? "" : "s"}`
                            : "You're all caught up"}
                        </p>
                      </div>
                      <button
                        type="button"
                        className="admin-notification-close"
                        onClick={() => setNotificationOpen(false)}
                        aria-label="Close notifications"
                      >
                        <X size={17} />
                      </button>
                    </div>

                    {unreadCount > 0 && (
                      <button
                        type="button"
                        className="admin-mark-all"
                        onClick={markAllNotificationsRead}
                      >
                        <CheckCheck size={14} />
                        MARK ALL AS READ
                      </button>
                    )}

                    <div className="admin-notification-list">
                      {notificationLoading ? (
                        <div className="admin-notification-empty">
                          <Clock size={22} />
                          <p>Loading notifications...</p>
                        </div>
                      ) : notificationError ? (
                        <div className="admin-notification-empty">
                          <AlertCircle size={22} />
                          <p>{notificationError}</p>
                        </div>
                      ) : notifications.length === 0 ? (
                        <div className="admin-notification-empty">
                          <Bell size={25} />
                          <h4>No notifications yet</h4>
                          <p>New order alerts will appear here.</p>
                        </div>
                      ) : (
                        notifications.map((notification) => (
                          <Link
                            to={notification.link || "/admin"}
                            key={notification.id}
                            className={`admin-notification-item ${
                              Number(notification.is_read) ? "read" : "unread"
                            }`}
                            onClick={() => {
                              markNotificationRead(notification.id);
                              setNotificationOpen(false);
                            }}
                          >
                            <span className="admin-notification-icon">
                              {notification.type === "new_order" ? (
                                <ShoppingBag size={17} />
                              ) : notification.type === "order_cancelled" ? (
                                <AlertCircle size={17} />
                              ) : (
                                <Bell size={17} />
                              )}
                            </span>
                            <span className="admin-notification-content">
                              <strong>{notification.title}</strong>
                              <span>{notification.message}</span>
                              <small>
                                {formatNotificationDate(
                                  notification.created_at,
                                )}
                              </small>
                            </span>
                            {!Number(notification.is_read) && (
                              <span className="admin-notification-unread-dot" />
                            )}
                          </Link>
                        ))
                      )}
                    </div>

                    <div className="admin-notification-footer">
                      THE COZY STITCH · STORE UPDATES
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <button
              type="button"
              className="admin-refresh-btn"
              onClick={() => fetchDashboardData()}
              disabled={loading}
            >
              <RefreshCw size={15} className={loading ? "spinning" : ""} />
              <span>{loading ? "Refreshing" : "Refresh"}</span>
            </button>

            <Link to="/" className="admin-store-btn">
              <Eye size={16} />
              <span>View Store</span>
            </Link>
          </div>
        </motion.header>

        {/* ERROR MESSAGE */}
        {error && (
          <motion.div
            className="admin-dashboard-error"
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <AlertCircle size={18} />
            <p>{error}</p>
            <button type="button" onClick={() => fetchDashboardData()}>
              Try again
            </button>
          </motion.div>
        )}

        {/* STATISTICS */}
        <motion.section className="admin-stats" variants={itemVariants}>
          {stats.map((stat) => {
            const Icon = stat.icon;

            return (
              <motion.article
                className={`admin-stat-card ${stat.color}`}
                key={stat.title}
                variants={itemVariants}
                whileHover={{ y: -4 }}
              >
                <div className="admin-stat-top">
                  <span>{stat.title}</span>
                  <span className="admin-stat-icon">
                    <Icon size={19} />
                  </span>
                </div>
                <h2>{loading ? "..." : stat.value}</h2>
                <p>{stat.note}</p>
              </motion.article>
            );
          })}
        </motion.section>
        {/* ANALYTICS OVERVIEW */}
        <motion.section className="admin-analytics" variants={itemVariants}>
          <div className="admin-analytics-header">
            <div>
              <span className="admin-analytics-eyebrow">
                PERFORMANCE INSIGHTS
              </span>
              <h2>Revenue Analytics</h2>
              <p>Track your store's payment performance over time.</p>
            </div>

            <select
              value={analyticsPeriod}
              onChange={(event) => setAnalyticsPeriod(event.target.value)}
              className="admin-analytics-filter"
              aria-label="Select analytics period"
            >
              <option value="7">Last 7 days</option>
              <option value="30">Last 30 days</option>
              <option value="365">Last 12 months</option>
            </select>
          </div>

          <div className="admin-analytics-summary">
            <div>
              <span>PAID REVENUE</span>
              <h3>
                <AnimatedNumber value={analyticsData.revenue} prefix="₹" />
              </h3>
            </div>

            <div>
              <span>PAID ORDERS</span>
              <h3>
                <AnimatedNumber value={analyticsData.orderCount} />
              </h3>
            </div>

            <div>
              <span>AVERAGE ORDER VALUE</span>
              <h3>
                <AnimatedNumber value={analyticsData.averageOrder} prefix="₹" />
              </h3>
            </div>
          </div>

          <div className="admin-analytics-chart">
            <div className="admin-chart-y-labels">
              <span>
                ₹{Math.round(analyticsData.maxRevenue).toLocaleString("en-IN")}
              </span>
              <span>
                ₹
                {Math.round(analyticsData.maxRevenue * 0.75).toLocaleString(
                  "en-IN",
                )}
              </span>
              <span>
                ₹
                {Math.round(analyticsData.maxRevenue * 0.5).toLocaleString(
                  "en-IN",
                )}
              </span>
              <span>
                ₹
                {Math.round(analyticsData.maxRevenue * 0.25).toLocaleString(
                  "en-IN",
                )}
              </span>
              <span>₹0</span>
            </div>

            <div className="admin-chart-visual">
              <div className="admin-chart-grid">
                {[1, 2, 3, 4, 5].map((line) => (
                  <span key={line} />
                ))}
              </div>

              {analyticsData.orderCount === 0 ? (
                <div className="admin-chart-empty">
                  <ShoppingBag size={27} />
                  <strong>No paid orders in this period</strong>
                  <span>
                    Your revenue chart will appear when payments are received.
                  </span>
                </div>
              ) : (
                <svg
                  viewBox="0 0 700 190"
                  preserveAspectRatio="none"
                  role="img"
                  aria-label="Revenue trend chart"
                >
                  <defs>
                    <linearGradient
                      id="adminRevenueGradient"
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop
                        offset="0%"
                        stopColor="#c8758b"
                        stopOpacity="0.25"
                      />
                      <stop
                        offset="100%"
                        stopColor="#c8758b"
                        stopOpacity="0.01"
                      />
                    </linearGradient>
                  </defs>

                  <motion.path
                    d={analyticsData.areaPath}
                    fill="url(#adminRevenueGradient)"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 0.8 }}
                  />

                  <motion.path
                    d={analyticsData.linePath}
                    fill="none"
                    stroke="#c8758b"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 1.5, ease: "easeInOut" }}
                  />

                  {analyticsData.points.map((point, index) => (
                    <motion.circle
                      key={`${analyticsPeriod}-${index}`}
                      cx={point.x}
                      cy={point.y}
                      r="4"
                      fill="#ffffff"
                      stroke="#c8758b"
                      strokeWidth="2.5"
                      initial={{ opacity: 0, scale: 0 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{
                        delay: 0.5 + index * 0.035,
                        duration: 0.25,
                      }}
                    />
                  ))}
                </svg>
              )}

              <div className="admin-chart-x-labels">
                {analyticsData.data.map((item, index) => (
                  <span key={index}>
                    {analyticsPeriod === "30" && index % 5 !== 0
                      ? ""
                      : item.label}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </motion.section>

        {/* MAIN DASHBOARD GRID */}
        <div className="admin-dashboard-grid">
          {/* RECENT ORDERS */}
          <motion.section
            className="admin-panel admin-orders-panel"
            id="orders"
            variants={itemVariants}
          >
            <div className="admin-panel-heading">
              <div>
                <span className="admin-eyebrow">STORE ACTIVITY</span>
                <h2>Recent Orders</h2>
              </div>
              <Link to="/admin/orders" className="admin-panel-link">
                View all <ArrowUpRight size={15} />
              </Link>
            </div>

            {statusMessage && (
              <div
                className={`admin-status-message ${statusError ? "error" : ""}`}
              >
                {statusError ? (
                  <AlertCircle size={16} />
                ) : (
                  <CheckCircle size={16} />
                )}
                {statusMessage}
              </div>
            )}

            {loading ? (
              <div className="admin-empty">
                <Clock size={25} />
                <p>Loading orders...</p>
              </div>
            ) : filteredOrders.length === 0 ? (
              <div className="admin-empty">
                <ShoppingBag size={25} />
                <p>
                  {searchTerm
                    ? "No orders match your search."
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
                      <th>Status</th>
                      <th>Update</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredOrders.map((order) => {
                      const orderId = order.id || order.order_number;

                      return (
                        <tr key={orderId}>
                          <td>
                            <strong>#{order.order_number || order.id}</strong>
                          </td>
                          <td>
                            <span className="admin-customer-name">
                              {order.full_name || "Customer"}
                            </span>
                            <small>{order.email || ""}</small>
                          </td>
                          <td>{formatDate(order.created_at)}</td>
                          <td>
                            <strong>{formatPrice(order.total)}</strong>
                          </td>
                          <td>
                            <span
                              className={`admin-order-status ${getStatusClass(order.status)}`}
                            >
                              {order.status || "Pending Payment"}
                            </span>
                          </td>
                          <td>
                            <select
                              className={`admin-status-select ${getStatusClass(order.status)}`}
                              value={order.status || "Pending Payment"}
                              disabled={
                                updatingOrderId === orderId ||
                                order.status === "Delivered"
                              }
                              onChange={(event) =>
                                handleStatusChange(order, event.target.value)
                              }
                            >
                              {order.status === "Delivered" && (
                                <option value="Delivered">Delivered</option>
                              )}

                              {ORDER_STATUSES.map((status) => (
                                <option key={status} value={status}>
                                  {status}
                                </option>
                              ))}
                            </select>
                            {updatingOrderId === orderId && (
                              <small className="admin-status-loading">
                                Saving...
                              </small>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </motion.section>

          {/* ORDERS AWAITING DELIVERY OTP */}
          <motion.section
            className="admin-panel admin-delivery-panel"
            variants={itemVariants}
          >
            <div className="admin-panel-heading">
              <div>
                <span className="admin-eyebrow">DELIVERY CONFIRMATION</span>
                <h2>Verify Deliveries</h2>
              </div>
              <Truck size={20} />
            </div>

            {(() => {
              const awaitingDelivery = orders.filter(
                (order) => order.status === "Out for Delivery",
              );

              if (awaitingDelivery.length === 0) {
                return (
                  <div className="admin-empty">
                    <CheckCircle size={25} />
                    <p>No orders are waiting for delivery verification.</p>
                  </div>
                );
              }

              return (
                <div className="admin-return-list">
                  {awaitingDelivery.map((order) => (
                    <article className="admin-return-card" key={order.id}>
                      <div className="admin-return-details">
                        <strong>Order #{order.order_number || order.id}</strong>
                        <p>Customer: {order.full_name || "Customer"}</p>
                        <p>Email: {order.email || "-"}</p>
                        <span className="admin-order-status shipped">
                          Out for Delivery
                        </span>
                      </div>

                      <div className="admin-otp-control">
                        <input
                          type="text"
                          inputMode="numeric"
                          autoComplete="one-time-code"
                          maxLength={6}
                          placeholder="6-digit delivery OTP"
                          aria-label={`Delivery OTP for order ${order.order_number || order.id}`}
                          value={deliveryOtps[order.id] || ""}
                          onChange={(event) =>
                            setDeliveryOtps((previous) => ({
                              ...previous,
                              [order.id]: event.target.value
                                .replace(/\D/g, "")
                                .slice(0, 6),
                            }))
                          }
                        />
                        <button
                          type="button"
                          disabled={otpLoading === `delivery-${order.id}`}
                          onClick={() => handleDeliveryOtp(order)}
                        >
                          {otpLoading === `delivery-${order.id}`
                            ? "Verifying..."
                            : "Verify Delivery"}
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              );
            })()}
          </motion.section>

          {/* RETURN REQUESTS */}
          <motion.section
            className="admin-panel admin-returns-panel"
            variants={itemVariants}
          >
            <div className="admin-panel-heading">
              <div>
                <span className="admin-eyebrow">CUSTOMER SERVICE</span>
                <h2>Return Requests</h2>
              </div>
              <Package size={20} />
            </div>

            {(() => {
              const returnRequests = orders.flatMap((order) =>
                (order.returns || []).map((returnItem) => ({
                  ...returnItem,
                  order,
                })),
              );

              if (returnRequests.length === 0) {
                return (
                  <div className="admin-empty">
                    <Package size={25} />
                    <p>No return requests yet.</p>
                  </div>
                );
              }

              return (
                <div className="admin-return-list">
                  {returnRequests.map(({ order, ...returnItem }) => {
                    const orderItem = (order.items || []).find(
                      (item) =>
                        String(item.id) === String(returnItem.order_item_id),
                    );

                    return (
                      <article
                        className="admin-return-card"
                        key={returnItem.id}
                      >
                        <div className="admin-return-details">
                          <strong>
                            Return #{returnItem.id} · Order #
                            {order.order_number || order.id}
                          </strong>

                          <p>Customer: {order.full_name || "Customer"}</p>

                          <p>
                            Product: {orderItem?.product_name || "Order item"}
                          </p>

                          <p>Quantity: {returnItem.quantity}</p>
                          <p>Reason: {returnItem.reason}</p>

                          <span
                            className={`admin-order-status ${getStatusClass(returnItem.status)}`}
                          >
                            {returnItem.status}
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
                                handleReturnStatus(returnItem.id, "Approved")
                              }
                            >
                              Approve
                            </button>

                            <button
                              type="button"
                              disabled={
                                otpLoading === `return-${returnItem.id}`
                              }
                              onClick={() =>
                                handleReturnStatus(returnItem.id, "Rejected")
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
                              onClick={() => handlePickupOtp(returnItem.id)}
                            >
                              {otpLoading === `pickup-${returnItem.id}`
                                ? "Verifying..."
                                : "Verify Pickup"}
                            </button>
                          </div>
                        )}
                      </article>
                    );
                  })}
                </div>
              );
            })()}
          </motion.section>

          {/* ORDER STATUS SUMMARY */}
          <motion.section
            className="admin-panel admin-status-panel"
            variants={itemVariants}
          >
            <div className="admin-panel-heading">
              <div>
                <span className="admin-eyebrow">ORDER BREAKDOWN</span>
                <h2>Order Status</h2>
              </div>
              <ShoppingBag size={19} />
            </div>

            <div className="admin-status-total">
              <strong>{loading ? "..." : orders.length}</strong>
              <span>Total orders</span>
            </div>

            <div className="admin-status-list">
              {orderStatusItems.map((item) => {
                const percentage = totalStatusOrders
                  ? (item.value / totalStatusOrders) * 100
                  : 0;

                return (
                  <div className="admin-status-row" key={item.label}>
                    <div className="admin-status-row-top">
                      <span>
                        <i className={item.className} />
                        {item.label}
                      </span>
                      <strong>{item.value}</strong>
                    </div>
                    <div className="admin-status-track">
                      <span
                        className={item.className}
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </motion.section>

          {/* LATEST PRODUCTS */}
          <motion.section
            className="admin-panel admin-products-panel"
            id="products"
            variants={itemVariants}
          >
            <div className="admin-panel-heading">
              <div>
                <span className="admin-eyebrow">YOUR HANDMADE COLLECTION</span>
                <h2>Latest Creations</h2>
              </div>
              <Link to="/admin/products" className="admin-panel-link">
                Manage <ArrowUpRight size={15} />
              </Link>
            </div>

            {loading ? (
              <div className="admin-empty">
                <p>Loading products...</p>
              </div>
            ) : latestProducts.length === 0 ? (
              <div className="admin-empty">
                <Package size={25} />
                <p>Your collection is waiting for its first creation.</p>
                <Link to="/admin/products">Add a product</Link>
              </div>
            ) : (
              <div className="admin-product-list">
                {latestProducts.map((product) => {
                  const image =
                    product.image || product.image_url || product.product_image;
                  const hasStock =
                    product.stock !== undefined && product.stock !== null;
                  const stock = Number(product.stock);

                  return (
                    <article
                      className="admin-product-row"
                      key={product.id || product.name}
                    >
                      <div className="admin-product-thumb">
                        {image ? (
                          <img
                            src={image}
                            alt={product.name || "Handmade product"}
                          />
                        ) : (
                          <Package size={22} />
                        )}
                      </div>
                      <div className="admin-product-details">
                        <strong>{product.name || "Untitled Creation"}</strong>
                        <span>{product.category || "Handmade"}</span>
                      </div>
                      <div className="admin-product-price">
                        <strong>{formatPrice(product.price)}</strong>
                        <small
                          className={
                            !hasStock || stock <= 0
                              ? "stock-out"
                              : stock <= 5
                                ? "stock-low"
                                : "stock-good"
                          }
                        >
                          {!hasStock
                            ? "Stock n/a"
                            : stock <= 0
                              ? "Out of stock"
                              : `${stock} in stock`}
                        </small>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}

            <Link to="/admin/products" className="admin-products-add">
              <Plus size={16} /> Add new creation
            </Link>
          </motion.section>

          {/* INVENTORY HEALTH */}
          <motion.section
            className="admin-panel admin-inventory-panel"
            id="inventory"
            variants={itemVariants}
          >
            <div className="admin-panel-heading">
              <div>
                <span className="admin-eyebrow">STOCK MANAGEMENT</span>
                <h2>Inventory Health</h2>
              </div>
              <Boxes size={20} />
            </div>

            <div className="admin-inventory-highlight">
              <div className="admin-inventory-icon">
                <Package size={22} />
              </div>
              <div>
                <strong>{products.length} products</strong>
                <span>In your collection</span>
              </div>
            </div>

            <div className="admin-inventory-alert low">
              <span>
                <AlertCircle size={17} /> Low stock
              </span>
              <strong>{lowStockProducts.length}</strong>
            </div>
            <div className="admin-inventory-alert out">
              <span>
                <AlertCircle size={17} /> Out of stock
              </span>
              <strong>{outOfStockProducts.length}</strong>
            </div>

            <Link to="/admin/inventory" className="admin-panel-link">
              Manage inventory <ArrowUpRight size={15} />
            </Link>
          </motion.section>
        </div>

        {/* QUICK ACTIONS */}
        <motion.section className="admin-quick-actions" variants={itemVariants}>
          <div>
            <span className="admin-eyebrow">KEEP YOUR STORE GROWING</span>
            <h2>What's next for your cozy store?</h2>
            <p>Manage your creations and keep your customer orders moving.</p>
          </div>
          <div className="admin-quick-action-buttons">
            <Link to="/admin/products">
              <Plus size={16} /> Add Product
            </Link>
            <Link to="/admin/orders">
              <Truck size={16} /> Manage Orders
            </Link>
          </div>
        </motion.section>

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

export default AdminDashboard;
