import { useCallback, useEffect, useMemo, useState } from "react";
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
  X,
  RefreshCw,
  CheckCircle2,
} from "lucide-react";
import { API_BASE_URL } from "../config/api";
import "../styles/OrderHistory.css";

const pageVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.12, delayChildren: 0.1 },
  },
};

const revealVariants = {
  hidden: { opacity: 0, y: 30 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.65, ease: [0.22, 1, 0.36, 1] },
  },
};

const cardVariants = {
  hidden: { opacity: 0, y: 30, scale: 0.97 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.55, ease: [0.22, 1, 0.36, 1] },
  },
  exit: {
    opacity: 0,
    y: -15,
    scale: 0.97,
    transition: { duration: 0.2 },
  },
};

const RETURN_REASONS = [
  "Damaged product",
  "Wrong product received",
  "Product not as described",
  "Quality issue",
  "Other",
];

function OrderHistory() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [cancelingOrderId, setCancelingOrderId] = useState(null);
  const [currentTime] = useState(() => Date.now());

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [dateFilter, setDateFilter] = useState("All");
  const [sortBy, setSortBy] = useState("newest");
  const [pageSize, setPageSize] = useState(5);
  const [currentPage, setCurrentPage] = useState(1);

  const [returnSelection, setReturnSelection] = useState(null);
  const [returnQuantity, setReturnQuantity] = useState(1);
  const [returnReason, setReturnReason] = useState("");
  const [submittingReturn, setSubmittingReturn] = useState(false);
  const [returnError, setReturnError] = useState("");
  const [returnSuccess, setReturnSuccess] = useState("");

  const getToken = () =>
    localStorage.getItem("token") ||
    localStorage.getItem("authToken") ||
    localStorage.getItem("TheCozyStitchToken");

  //* FETCH CUSTOMER ORDERS
  const fetchOrders = useCallback(async () => {
    const token = getToken();

    if (!token) {
      throw new Error("Please login to view your order history.");
    }

    const response = await fetch(`${API_BASE_URL}/orders`, {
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
  }, []);

  useEffect(() => {
    const loadOrders = async () => {
      try {
        await fetchOrders();
      } catch (err) {
        console.error("Order history error:", err);
        setError(err.message || "Unable to load orders. Please try again.");
      } finally {
        setLoading(false);
      }
    };

    loadOrders();
  }, [fetchOrders]);

  //* RETURN ELIGIBILITY
  const isReturnWindowOpen = (order) => {
    if (currentTime === null || order.status !== "Delivered" || !order.delivered_at) {
      return false;
    }

    const deliveredDate = new Date(order.delivered_at);

    if (Number.isNaN(deliveredDate.getTime())) {
      return false;
    }

    const sevenDays = 7 * 24 * 60 * 60 * 1000;
    const elapsed = currentTime - deliveredDate.getTime();

    return elapsed >= 0 && elapsed <= sevenDays;
  };

  //* GET RETURNS FOR A PARTICULAR ORDER ITEM
  const getItemReturns = (order, item) => {
    return (order.returns || []).filter(
      (returnItem) => Number(returnItem.order_item_id) === Number(item.id),
    );
  };

  //* CALCULATE REMAINING RETURNABLE QUANTITY
  const getRemainingQuantity = (order, item) => {
    const requestedQuantity = getItemReturns(order, item)
      .filter(
        (returnItem) => String(returnItem.status).toLowerCase() !== "rejected",
      )
      .reduce(
        (total, returnItem) => total + Number(returnItem.quantity || 0),
        0,
      );

    return Math.max(0, Number(item.quantity || 0) - requestedQuantity);
  };

  //* OPEN RETURN MODAL
  const openReturnModal = (order, item) => {
    const remaining = getRemainingQuantity(order, item);

    if (!isReturnWindowOpen(order) || remaining <= 0) {
      return;
    }

    setReturnSelection({ order, item });
    setReturnQuantity(1);
    setReturnReason("");
    setReturnError("");
    setReturnSuccess("");
  };

  const closeReturnModal = () => {
    if (submittingReturn) return;

    setReturnSelection(null);
    setReturnError("");
    setReturnSuccess("");
  };

  //* SUBMIT RETURN REQUEST
  const handleReturnRequest = async (event) => {
    event.preventDefault();

    if (!returnSelection || submittingReturn) return;

    const { order, item } = returnSelection;
    const remaining = getRemainingQuantity(order, item);

    if (!returnReason) {
      setReturnError("Please select a reason for returning this product.");
      return;
    }

    if (
      !Number.isInteger(Number(returnQuantity)) ||
      Number(returnQuantity) < 1 ||
      Number(returnQuantity) > remaining
    ) {
      setReturnError("Please select a valid return quantity.");
      return;
    }

    try {
      setSubmittingReturn(true);
      setReturnError("");

      const token = getToken();

      if (!token) {
        throw new Error("Please login to request a return.");
      }

      const response = await fetch(
        `${API_BASE_URL}/orders/${order.id}/returns`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            orderItemId: item.id,
            quantity: Number(returnQuantity),
            reason: returnReason,
          }),
        },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to submit return request.");
      }

      const newReturn = {
        id: data.returnId,
        order_id: order.id,
        order_item_id: item.id,
        quantity: Number(returnQuantity),
        reason: returnReason,
        status: data.status || "Requested",
        created_at: new Date().toISOString(),
      };

      setOrders((previousOrders) =>
        previousOrders.map((existingOrder) =>
          existingOrder.id === order.id
            ? {
                ...existingOrder,
                returns: [...(existingOrder.returns || []), newReturn],
              }
            : existingOrder,
        ),
      );

      setReturnSuccess(
        data.message || "Your return request has been submitted successfully.",
      );

      setTimeout(() => {
        setReturnSelection(null);
        setReturnSuccess("");
      }, 1800);
    } catch (err) {
      console.error("Return Request Error:", err);
      setReturnError(err.message || "Unable to submit your return request.");
    } finally {
      setSubmittingReturn(false);
    }
  };

  //* CANCEL CUSTOMER ORDER
  const handleCancelOrder = async (order) => {
    const canCancel =
      order.status === "Pending Payment" && order.payment_status !== "paid";

    if (!canCancel || cancelingOrderId !== null) return;

    const confirmed = window.confirm(
      `Are you sure you want to cancel order #${order.order_number}? This action cannot be undone.`,
    );

    if (!confirmed) return;

    try {
      setCancelingOrderId(order.id);

      const token = getToken();

      if (!token) {
        throw new Error("Please login to cancel your order.");
      }

      const response = await fetch(
        `${API_BASE_URL}/orders/${order.order_number || order.id}/cancel`,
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

      setOrders((previousOrders) =>
        previousOrders.map((item) =>
          item.id === order.id ? { ...item, status: "Cancelled" } : item,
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

  const totalPages = Math.max(1, Math.ceil(filteredOrders.length / pageSize));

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

  const getReturnStatusClass = (status) => {
    const value = String(status || "").toLowerCase();

    if (value === "approved") return "approved";
    if (value === "rejected") return "rejected";
    if (value === "picked up") return "picked-up";

    return "requested";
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
                      ["Pending Payment", "Processing"].includes(
                        order.status,
                      ) && order.payment_status !== "paid";

                    const canRequestReturn = isReturnWindowOpen(order);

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

                        {order.status === "Delivered" && (
                          <div className="history-return-window">
                            <RefreshCw size={15} />
                            {canRequestReturn
                              ? "Eligible for return within 7 days of delivery."
                              : "The 7-day return window has closed or delivery date is unavailable."}
                          </div>
                        )}

                        <div className="history-order-products">
                          {(order.items || []).map((item, itemIndex) => {
                            const itemReturns = getItemReturns(order, item);
                            const remainingQuantity = getRemainingQuantity(
                              order,
                              item,
                            );

                            return (
                              <motion.div
                                className="history-product-wrapper"
                                key={`${item.id || item.product_id}-${itemIndex}`}
                                initial={{ opacity: 0, x: -15 }}
                                animate={{ opacity: 1, x: 0 }}
                                transition={{
                                  delay: index * 0.08 + itemIndex * 0.06,
                                }}
                              >
                                <div className="history-product">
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
                                </div>

                                {itemReturns.length > 0 && (
                                  <div className="history-return-list">
                                    {itemReturns.map((returnItem) => (
                                      <div
                                        className="history-return-entry"
                                        key={returnItem.id}
                                      >
                                        <div>
                                          <span>
                                            Return · Qty {returnItem.quantity}
                                          </span>
                                          <small>{returnItem.reason}</small>
                                        </div>

                                        <span
                                          className={`history-return-status history-return-status-${getReturnStatusClass(
                                            returnItem.status,
                                          )}`}
                                        >
                                          {returnItem.status}
                                        </span>
                                      </div>
                                    ))}
                                  </div>
                                )}

                                {canRequestReturn && remainingQuantity > 0 && (
                                  <div className="history-product-return-action">
                                    <span>
                                      {remainingQuantity} item
                                      {remainingQuantity > 1 ? "s" : ""}{" "}
                                      eligible for return
                                    </span>

                                    <button
                                      type="button"
                                      onClick={() =>
                                        openReturnModal(order, item)
                                      }
                                    >
                                      <RefreshCw size={13} />
                                      REQUEST RETURN
                                    </button>
                                  </div>
                                )}
                              </motion.div>
                            );
                          })}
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

      {/* RETURN REQUEST MODAL */}
      <AnimatePresence>
        {returnSelection && (
          <motion.div
            className="return-modal-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeReturnModal}
          >
            <motion.div
              className="return-modal"
              initial={{ opacity: 0, y: 35, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 20, scale: 0.97 }}
              transition={{ duration: 0.3 }}
              onClick={(event) => event.stopPropagation()}
              role="dialog"
              aria-modal="true"
              aria-labelledby="return-modal-title"
            >
              <button
                type="button"
                className="return-modal-close"
                onClick={closeReturnModal}
                disabled={submittingReturn}
                aria-label="Close return form"
              >
                <X size={19} />
              </button>

              {returnSuccess ? (
                <div className="return-success">
                  <CheckCircle2 size={45} />
                  <h2>Request Submitted</h2>
                  <p>{returnSuccess}</p>
                </div>
              ) : (
                <>
                  <span className="return-modal-eyebrow">THE COZY STITCH</span>
                  <h2 id="return-modal-title">
                    Request a <i>Return.</i>
                  </h2>
                  <p className="return-modal-description">
                    Tell us why you would like to return this handmade creation.
                  </p>

                  <div className="return-modal-product">
                    <img
                      src={returnSelection.item.product_image}
                      alt={returnSelection.item.product_name}
                    />
                    <div>
                      <strong>{returnSelection.item.product_name}</strong>
                      <span>Order #{returnSelection.order.order_number}</span>
                    </div>
                  </div>

                  <form onSubmit={handleReturnRequest}>
                    <label htmlFor="return-quantity">RETURN QUANTITY</label>
                    <select
                      id="return-quantity"
                      value={returnQuantity}
                      onChange={(event) =>
                        setReturnQuantity(Number(event.target.value))
                      }
                      disabled={submittingReturn}
                    >
                      {Array.from(
                        {
                          length: getRemainingQuantity(
                            returnSelection.order,
                            returnSelection.item,
                          ),
                        },
                        (_, index) => index + 1,
                      ).map((quantity) => (
                        <option key={quantity} value={quantity}>
                          {quantity}
                        </option>
                      ))}
                    </select>

                    <label htmlFor="return-reason">REASON FOR RETURN</label>
                    <select
                      id="return-reason"
                      value={returnReason}
                      onChange={(event) => setReturnReason(event.target.value)}
                      disabled={submittingReturn}
                    >
                      <option value="">Select a reason</option>
                      {RETURN_REASONS.map((reason) => (
                        <option key={reason} value={reason}>
                          {reason}
                        </option>
                      ))}
                    </select>

                    {returnError && (
                      <p className="return-form-error">{returnError}</p>
                    )}

                    <p className="return-policy-note">
                      Return requests are subject to approval. Refund processing
                      is handled separately according to the store's return
                      policy.
                    </p>

                    <button
                      type="submit"
                      className="return-submit-btn"
                      disabled={submittingReturn}
                    >
                      {submittingReturn
                        ? "SUBMITTING..."
                        : "SUBMIT RETURN REQUEST"}
                    </button>
                  </form>
                </>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.main>
  );
}

export default OrderHistory;
