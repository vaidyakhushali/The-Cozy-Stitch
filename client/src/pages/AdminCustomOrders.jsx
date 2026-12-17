import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  RefreshCw,
  Search,
  ShoppingBag,
  CalendarDays,
  User,
  Mail,
  Phone,
  Image as ImageIcon,
  IndianRupee,
  Package,
  Clock,
  CheckCircle,
  XCircle,
} from "lucide-react";

import { API_BASE_URL } from "../config/api";
import "../styles/AdminCustomOrders.css";

const STATUSES = [
  "Pending",
  "Accepted",
  "Rejected",
  "In Progress",
  "Completed",
  "Cancelled",
];

const getToken = () =>
  localStorage.getItem("token") ||
  localStorage.getItem("authToken") ||
  localStorage.getItem("TheCozyStitchToken");

const getOrdersFromResponse = (data) => {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.orders)) return data.orders;
  if (Array.isArray(data?.data)) return data.data;
  if (Array.isArray(data?.data?.orders)) return data.data.orders;
  return [];
};

const getImageUrl = (path) => {
  if (!path) return "";

  if (path.startsWith("http")) return path;

  const origin = new URL(API_BASE_URL, window.location.origin).origin;

  return `${origin}${path.startsWith("/") ? "" : "/"}${path}`;
};

function AdminCustomOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [updatingId, setUpdatingId] = useState(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const fetchCustomOrders = useCallback(async (showRefresh = false) => {
    try {
      if (showRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError("");

      const response = await fetch(`${API_BASE_URL}/custom-orders`, {
        headers: {
          Authorization: `Bearer ${getToken()}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to load custom orders.");
      }

      setOrders(getOrdersFromResponse(data));
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      fetchCustomOrders();
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, [fetchCustomOrders]);

  const updateOrder = async (orderId, status, adminNotes) => {
    try {
      setUpdatingId(orderId);
      setMessage("");
      setError("");

      const response = await fetch(`${API_BASE_URL}/custom-orders/${orderId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${getToken()}`,
        },
        body: JSON.stringify({
          status,
          admin_notes: adminNotes,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Could not update this order.");
      }

      setOrders((previous) =>
        previous.map((order) =>
          order.id === orderId
            ? { ...order, status, admin_notes: adminNotes }
            : order,
        ),
      );

      setMessage(`Custom order #${orderId} updated successfully.`);
    } catch (err) {
      setError(err.message || "Unable to update order.");
    } finally {
      setUpdatingId(null);
    }
  };

  const filteredOrders = orders.filter((order) => {
    const searchText = search.toLowerCase();

    const matchesSearch =
      String(order.id || "").includes(searchText) ||
      (order.full_name || "").toLowerCase().includes(searchText) ||
      (order.email || "").toLowerCase().includes(searchText) ||
      (order.product_type || "").toLowerCase().includes(searchText);

    const matchesStatus =
      statusFilter === "All" || order.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  const pendingCount = orders.filter(
    (order) => order.status === "Pending",
  ).length;

  const acceptedCount = orders.filter(
    (order) => order.status === "Accepted",
  ).length;

  const completedCount = orders.filter(
    (order) => order.status === "Completed",
  ).length;

  if (loading) {
    return (
      <div className="admin-custom-page">
        <div className="admin-custom-loading">
          <RefreshCw className="spin" size={25} />
          <p>Loading custom orders...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="admin-custom-page">
      <div className="admin-custom-header">
        <div>
          <Link to="/admin" className="admin-custom-back">
            <ArrowLeft size={17} />
            Back to Dashboard
          </Link>

          <p className="admin-custom-eyebrow">THE COZY STITCH · ADMIN</p>
          <h1>Custom Orders</h1>
          <p className="admin-custom-subtitle">
            Manage personalized crochet requests from your customers.
          </p>
        </div>

        <button
          className="admin-custom-refresh"
          onClick={() => fetchCustomOrders(true)}
          disabled={refreshing}
        >
          <RefreshCw size={16} className={refreshing ? "spin" : ""} />
          Refresh
        </button>
      </div>

      <div className="admin-custom-stats">
        <div className="admin-custom-stat">
          <span>Total Requests</span>
          <strong>{orders.length}</strong>
        </div>

        <div className="admin-custom-stat">
          <span>Pending</span>
          <strong>{pendingCount}</strong>
        </div>

        <div className="admin-custom-stat">
          <span>Accepted</span>
          <strong>{acceptedCount}</strong>
        </div>

        <div className="admin-custom-stat">
          <span>Completed</span>
          <strong>{completedCount}</strong>
        </div>
      </div>

      {message && (
        <div className="admin-custom-message success">
          <CheckCircle size={17} />
          {message}
        </div>
      )}

      {error && (
        <div className="admin-custom-message error">
          <XCircle size={17} />
          {error}
        </div>
      )}

      <div className="admin-custom-toolbar">
        <div className="admin-custom-search">
          <Search size={18} />
          <input
            type="text"
            placeholder="Search by customer, email or order ID..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="All">All Statuses</option>
          {STATUSES.map((status) => (
            <option key={status} value={status}>
              {status}
            </option>
          ))}
        </select>
      </div>

      <div className="admin-custom-results">
        Showing {filteredOrders.length} of {orders.length} requests
      </div>

      {filteredOrders.length === 0 ? (
        <div className="admin-custom-empty">
          <ShoppingBag size={38} />
          <h3>No custom orders found</h3>
          <p>
            {orders.length === 0
              ? "Customer custom order requests will appear here."
              : "Try changing your search or status filter."}
          </p>
        </div>
      ) : (
        <div className="admin-custom-list">
          {filteredOrders.map((order) => (
            <CustomOrderCard
              key={order.id}
              order={order}
              updating={updatingId === order.id}
              onUpdate={updateOrder}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function CustomOrderCard({ order, updating, onUpdate }) {
  const [status, setStatus] = useState(order.status || "Pending");
  const [adminNotes, setAdminNotes] = useState(order.admin_notes || "");

  const imageUrl = getImageUrl(order.reference_image);

  return (
    <article className="admin-custom-card">
      <div className="admin-custom-card-top">
        <div>
          <span className="admin-custom-order-id">REQUEST #{order.id}</span>
          <h3>{order.product_type || "Custom Product"}</h3>
        </div>

        <span
          className={`admin-custom-status ${String(order.status || "Pending")
            .toLowerCase()
            .replace(/\s+/g, "-")}`}
        >
          {order.status || "Pending"}
        </span>
      </div>

      <div className="admin-custom-details">
        <div>
          <User size={16} />
          <span>{order.full_name}</span>
        </div>

        <div>
          <Mail size={16} />
          <span>{order.email}</span>
        </div>

        <div>
          <Phone size={16} />
          <span>{order.whatsapp_number}</span>
        </div>

        <div>
          <Package size={16} />
          <span>Quantity: {order.quantity}</span>
        </div>

        <div>
          <IndianRupee size={16} />
          <span>
            Budget:{" "}
            {order.budget
              ? `₹${Number(order.budget).toLocaleString("en-IN")}`
              : "Not specified"}
          </span>
        </div>

        <div>
          <CalendarDays size={16} />
          <span>
            Delivery:{" "}
            {order.required_delivery_date
              ? new Date(order.required_delivery_date).toLocaleDateString(
                  "en-IN",
                )
              : "Not specified"}
          </span>
        </div>

        {order.preferred_yarn_color && (
          <div>
            <ShoppingBag size={16} />
            <span>Yarn colour: {order.preferred_yarn_color}</span>
          </div>
        )}

        <div>
          <Clock size={16} />
          <span>
            Submitted:{" "}
            {order.created_at
              ? new Date(order.created_at).toLocaleString("en-IN")
              : "Date unavailable"}
          </span>
        </div>
      </div>

      <div className="admin-custom-description">
        <h4>Customization Details</h4>
        <p>{order.customization_details || "No details provided."}</p>
      </div>

      {imageUrl && (
        <div className="admin-custom-reference">
          <h4>
            <ImageIcon size={16} />
            Reference Image
          </h4>
          <a href={imageUrl} target="_blank" rel="noreferrer">
            <img src={imageUrl} alt="Customer reference" />
            <span>View full image</span>
          </a>
        </div>
      )}

      <div className="admin-custom-update">
        <h4>Manage Request</h4>

        <label>Status</label>
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          disabled={updating}
        >
          {STATUSES.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>

        <label>Admin Notes</label>
        <textarea
          value={adminNotes}
          onChange={(e) => setAdminNotes(e.target.value)}
          placeholder="Add internal notes about this request..."
          rows={3}
          disabled={updating}
        />

        <button
          onClick={() => onUpdate(order.id, status, adminNotes)}
          disabled={
            updating ||
            (status === order.status &&
              adminNotes === (order.admin_notes || ""))
          }
        >
          {updating ? "Saving..." : "Save Changes"}
        </button>
      </div>
    </article>
  );
}

export default AdminCustomOrders;
