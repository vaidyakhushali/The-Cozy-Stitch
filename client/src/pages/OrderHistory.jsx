
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  Package,
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  ShoppingBag,
  Search,
  ChevronLeft,
  ChevronRight,
  SlidersHorizontal,
  IndianRupee,
  RotateCcw,
} from "lucide-react";
import "../styles/OrderHistory.css";

const pageVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.12,
      delayChildren: 0.1,
    },
  },
};

const revealVariants = {
  hidden: { opacity: 0, y: 30 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.65,
      ease: [0.22, 1, 0.36, 1],
    },
  },
};

const cardVariants = {
  hidden: { opacity: 0, y: 30, scale: 0.97 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: {
      duration: 0.55,
      ease: [0.22, 1, 0.36, 1],
    },
  },
  exit: {
    opacity: 0,
    y: -15,
    scale: 0.97,
    transition: { duration: 0.2 },
  },
};

function OrderHistory() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [cancelingOrderId, setCancelingOrderId] = useState(null);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [dateFilter, setDateFilter] = useState("All");
  const [sortBy, setSortBy] = useState("newest");
  const [pageSize, setPageSize] = useState(5);
  const [currentPage, setCurrentPage] = useState(1);

  // FETCH CUSTOMER ORDERS
  useEffect(() => {
    const fetchOrders = async () => {
      try {
        const token = localStorage.getItem("token");

        if (!token) {
          throw new Error("Please login to view your order history.");
        }

        const response = await fetch("http://localhost:5000/api/orders", {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Unable to load your orders.");
        }

        setOrders(Array.isArray(data) ? data : []);
      } catch (err) {
        console.error("Order history error:", err);
        setError(err.message || "Unable to load orders. Please try again.");
      } finally {
        setLoading(false);
      }
    };

    fetchOrders();
  }, []);

  // CANCEL CUSTOMER ORDER
  const handleCancelOrder = async (order) => {
    const canCancel =
      order.status === "Pending Payment" &&
      order.payment_status !== "paid";

    if (!canCancel || cancelingOrderId !== null) {
      return;
    }

    const confirmed = window.confirm(
      `Are you sure you want to cancel order #${order.order_number}? This action cannot be undone.`,
    );

    if (!confirmed) {
      return;
    }

    try {
      setCancelingOrderId(order.id);

      const token = localStorage.getItem("token");

      if (!token) {
        throw new Error("Please login to cancel your order.");
      }

      const response = await fetch(
        `http://localhost:5000/api/orders/${order.order_number || order.id}/cancel`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to cancel this order.");
      }

      // UPDATE ORDER STATUS IMMEDIATELY
      setOrders((previousOrders) =>
        previousOrders.map((item) =>
          item.id === order.id
            ? { ...item, status: "Cancelled" }
            : item,
        ),
      );

      window.alert("Your order has been cancelled successfully.");
    } catch (err) {
      console.error("Cancel Order Error:", err);
      window.alert(err.message || "Unable to cancel your order.");
    } finally {
      setCancelingOrderId(null);
    }
  };

  const filteredOrders = useMemo(() => {
    let result = [...orders];

    if (search.trim()) {
      const term = search.toLowerCase();

      result = result.filter((order) => {
        const orderMatch = String(order.order_number || "")
          .toLowerCase()
          .includes(term);

        const productMatch = (order.items || []).some((item) =>
          String(item.product_name || "")
            .toLowerCase()
            .includes(term),
        );

        return orderMatch || productMatch;
      });
    }

    if (statusFilter !== "All") {
      result = result.filter(
        (order) =>
          String(order.status || "").toLowerCase() ===
          statusFilter.toLowerCase(),
      );
    }

    if (dateFilter !== "All") {
      const now = new Date();
      let days = 0;

      if (dateFilter === "7 days") days = 7;
      if (dateFilter === "30 days") days = 30;
      if (dateFilter === "3 months") days = 90;

      const cutoff = new Date(now);
      cutoff.setDate(now.getDate() - days);

      result = result.filter((order) => {
        if (!order.created_at) return false;

        const orderDate = new Date(order.created_at);
        return orderDate >= cutoff && orderDate <= now;
      });
    }

    result.sort((a, b) => {
      if (sortBy === "newest") {
        return new Date(b.created_at) - new Date(a.created_at);
      }

      if (sortBy === "oldest") {
        return new Date(a.created_at) - new Date(b.created_at);
      }

      if (sortBy === "highest") {
        return Number(b.total) - Number(a.total);
      }

      if (sortBy === "lowest") {
        return Number(a.total) - Number(b.total);
      }

      return 0;
    });

    return result;
  }, [orders, search, statusFilter, dateFilter, sortBy]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredOrders.length / pageSize),
  );

  const paginatedOrders = filteredOrders.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize,
  );

  const totalOrderValue = orders.reduce(
    (total, order) => total + Number(order.total || 0),
    0,
  );

  const formatPrice = (price) =>
    `₹${Number(price || 0).toLocaleString("en-IN")}`;

  const resetFilters = () => {
    setSearch("");
    setStatusFilter("All");
    setDateFilter("All");
    setSortBy("newest");
    setPageSize(5);
    setCurrentPage(1);
  };

  const changeFilter = (setter, value) => {
    setter(value);
    setCurrentPage(1);
  };

  const getStatusClass = (status) => {
    const value = String(status || "").toLowerCase();

    if (value.includes("delivered")) return "delivered";
    if (value.includes("shipped")) return "shipped";
    if (value.includes("processing")) return "processing";
    if (value.includes("cancelled")) return "cancelled";
    if (value.includes("pending")) return "pending";

    return "default";
  };

  return (
    <motion.main
      className="order-history-page"
      variants={pageVariants}
      initial="hidden"
      animate="visible"
    >
      <motion.div variants={revealVariants}>
        <Link to="/" className="history-back">
          <ArrowLeft size={16} />
          BACK TO HOME
        </Link>
      </motion.div>

      <motion.div className="history-heading" variants={revealVariants}>
        <span>YOUR COZY STITCH JOURNEY</span>
        <h1>
          Order <i>History.</i>
        </h1>
        <p>Every little handmade treasure, all in one place.</p>
      </motion.div>

      {loading ? (
        <motion.div className="history-empty" variants={revealVariants}>
          <Package size={42} />
          <h2>Loading your orders...</h2>
        </motion.div>
      ) : error ? (
        <motion.div className="history-empty" variants={revealVariants}>
          <Package size={42} />
          <h2>Something went wrong</h2>
          <p>{error}</p>
        </motion.div>
      ) : (
        <>
          <motion.div className="history-stats" variants={revealVariants}>
            <motion.div
              className="history-stat-card"
              whileHover={{ y: -7, scale: 1.02 }}
              transition={{ duration: 0.3 }}
            >
              <Package size={23} />
              <div>
                <span>TOTAL ORDERS</span>
                <strong>{orders.length}</strong>
              </div>
            </motion.div>

            <motion.div
              className="history-stat-card"
              whileHover={{ y: -7, scale: 1.02 }}
              transition={{ duration: 0.3 }}
            >
              <IndianRupee size={23} />
              <div>
                <span>TOTAL ORDER VALUE</span>
                <strong>{formatPrice(totalOrderValue)}</strong>
              </div>
            </motion.div>
          </motion.div>

          {orders.length > 0 && (
            <motion.section
              className="history-filter-panel"
              variants={revealVariants}
            >
              <div className="history-filter-heading">
                <h2>
                  <SlidersHorizontal size={18} />
                  Find Your Orders
                </h2>

                <motion.button
                  type="button"
                  onClick={resetFilters}
                  whileHover={{ scale: 1.04 }}
                  whileTap={{ scale: 0.96 }}
                >
                  <RotateCcw size={13} />
                  RESET FILTERS
                </motion.button>
              </div>

              <div className="history-filter-grid">
                <div className="history-search-box">
                  <Search size={17} />

                  <input
                    type="text"
                    placeholder="Search orders or handmade creations..."
                    value={search}
                    onChange={(e) => changeFilter(setSearch, e.target.value)}
                  />
                </div>

                <select
                  value={statusFilter}
                  onChange={(e) =>
                    changeFilter(setStatusFilter, e.target.value)
                  }
                >
                  <option value="All">All Statuses</option>
                  <option value="Pending Payment">Pending Payment</option>
                  <option value="Processing">Processing</option>
                  <option value="Shipped">Shipped</option>
                  <option value="Delivered">Delivered</option>
                  <option value="Cancelled">Cancelled</option>
                </select>

                <select
                  value={dateFilter}
                  onChange={(e) => changeFilter(setDateFilter, e.target.value)}
                >
                  <option value="All">All Time</option>
                  <option value="7 days">Last 7 Days</option>
                  <option value="30 days">Last 30 Days</option>
                  <option value="3 months">Last 3 Months</option>
                </select>

                <select
                  value={sortBy}
                  onChange={(e) => changeFilter(setSortBy, e.target.value)}
                >
                  <option value="newest">Newest First</option>
                  <option value="oldest">Oldest First</option>
                  <option value="highest">Highest Amount</option>
                  <option value="lowest">Lowest Amount</option>
                </select>
              </div>

              <div className="history-filter-footer">
                <span>Showing {filteredOrders.length} matching orders</span>

                <label>
                  Show
                  <select
                    value={pageSize}
                    onChange={(e) => {
                      setPageSize(Number(e.target.value));
                      setCurrentPage(1);
                    }}
                  >
                    <option value={5}>5</option>
                    <option value={10}>10</option>
                    <option value={20}>20</option>
                  </select>
                  per page
                </label>
              </div>
            </motion.section>
          )}

          {orders.length === 0 ? (
            <motion.div className="history-empty" variants={revealVariants}>
              <Package size={42} />
              <h2>No orders yet</h2>
              <p>Your handmade journey begins with your first cozy creation.</p>

              <Link to="/" className="history-shop-btn">
                EXPLORE OUR CREATIONS
                <ArrowRight size={16} />
              </Link>
            </motion.div>
          ) : filteredOrders.length === 0 ? (
            <motion.div className="history-empty" variants={revealVariants}>
              <Search size={40} />
              <h2>No matching orders</h2>
              <p>Try changing your search or filters.</p>

              <button className="history-reset-btn" onClick={resetFilters}>
                CLEAR FILTERS
              </button>
            </motion.div>
          ) : (
            <>
              <motion.div className="history-orders" layout>
                <AnimatePresence mode="popLayout">
                  {paginatedOrders.map((order, index) => {
                    const canCancel =
                      order.status === "Pending Payment" &&
                      order.payment_status !== "paid";

                    return (
                      <motion.article
                        className="history-order-card"
                        key={order.order_number || order.id}
                        variants={cardVariants}
                        initial="hidden"
                        animate="visible"
                        exit="exit"
                        layout
                        whileHover={{
                          y: -7,
                          borderColor: "#A66B70",
                          transition: { duration: 0.3 },
                        }}
                      >
                        <div className="history-order-top">
                          <div>
                            <span>ORDER NUMBER</span>
                            <h3>#{order.order_number}</h3>
                          </div>

                          <span
                            className={`history-status history-status-${getStatusClass(
                              order.status,
                            )}`}
                          >
                            {order.status || "Pending"}
                          </span>
                        </div>

                        <div className="history-order-date">
                          <CalendarDays size={15} />

                          {order.created_at
                            ? new Date(order.created_at).toLocaleDateString(
                                "en-IN",
                                {
                                  day: "numeric",
                                  month: "long",
                                  year: "numeric",
                                },
                              )
                            : "Date unavailable"}
                        </div>

                        <div className="history-order-products">
                          {(order.items || []).map((item, itemIndex) => (
                            <motion.div
                              className="history-product"
                              key={`${item.product_id}-${item.color}-${itemIndex}`}
                              initial={{ opacity: 0, x: -15 }}
                              animate={{ opacity: 1, x: 0 }}
                              transition={{
                                delay: index * 0.08 + itemIndex * 0.06,
                              }}
                            >
                              <img
                                src={item.product_image}
                                alt={item.product_name}
                              />

                              <div>
                                <strong>{item.product_name}</strong>
                                <span>
                                  {item.color || "Original"} · Qty{" "}
                                  {item.quantity || 1}
                                </span>
                              </div>
                            </motion.div>
                          ))}
                        </div>

                        <div className="history-order-bottom">
                          <span>ORDER TOTAL</span>
                          <strong>{formatPrice(order.total)}</strong>
                        </div>

                        {canCancel && (
                          <div className="history-cancel-wrapper">
                            <button
                              type="button"
                              className="history-cancel-btn"
                              onClick={() => handleCancelOrder(order)}
                              disabled={cancelingOrderId !== null}
                            >
                              {cancelingOrderId === order.id
                                ? "CANCELLING..."
                                : "CANCEL ORDER"}
                            </button>
                          </div>
                        )}
                      </motion.article>
                    );
                  })}
                </AnimatePresence>
              </motion.div>

              {totalPages > 1 && (
                <motion.div
                  className="history-pagination"
                  variants={revealVariants}
                >
                  <motion.button
                    disabled={currentPage === 1}
                    onClick={() => setCurrentPage((page) => page - 1)}
                    whileHover={{ x: -3 }}
                    whileTap={{ scale: 0.95 }}
                  >
                    <ChevronLeft size={17} />
                    Previous
                  </motion.button>

                  <div>
                    Page <strong>{currentPage}</strong> of{" "}
                    <strong>{totalPages}</strong>
                  </div>

                  <motion.button
                    disabled={currentPage === totalPages}
                    onClick={() => setCurrentPage((page) => page + 1)}
                    whileHover={{ x: 3 }}
                    whileTap={{ scale: 0.95 }}
                  >
                    Next
                    <ChevronRight size={17} />
                  </motion.button>
                </motion.div>
              )}
            </>
          )}
        </>
      )}

      <motion.div variants={revealVariants}>
        <Link to="/" className="history-continue">
          <ShoppingBag size={16} />
          CONTINUE SHOPPING
        </Link>
      </motion.div>
    </motion.main>
  );
}

export default OrderHistory;
