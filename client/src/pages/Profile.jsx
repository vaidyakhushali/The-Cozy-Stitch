import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  UserRound,
  Mail,
  Phone,
  MapPin,
  Package,
  ArrowRight,
  Save,
  ArrowLeft,
  ShoppingBag,
  IndianRupee,
  CheckCircle2,
  Sparkles,
} from "lucide-react";

import { API_BASE_URL } from "../config/api";
import "../styles/Profile.css";

function Profile() {
  const [profile, setProfile] = useState(() => {
    const checkout = JSON.parse(
      localStorage.getItem("TheCozyStitchCheckout") || "null",
    );

    const savedProfile = JSON.parse(
      localStorage.getItem("TheCozyStitchProfile") || "null",
    );

    return {
      fullName: "",
      email: "",
      phone: "",
      address: "",
      city: "",
      state: "",
      pincode: "",
      ...(checkout?.customer || {}),
      ...(savedProfile || {}),
    };
  });

  const [saved, setSaved] = useState(false);

  //*ORDER STATES
  const [orders, setOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [ordersError, setOrdersError] = useState("");

  //*FETCH CUSTOMER ORDERS FROM DATABASE
  useEffect(() => {
    const fetchOrders = async () => {
      try {
        const token = localStorage.getItem("token");

        if (!token) {
          throw new Error("Please login to view your orders.");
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

        const customerOrders = Array.isArray(data) ? data : [];

        setOrders(customerOrders);
        setOrdersError("");
      } catch (error) {
        console.error("Profile orders error:", error);
        setOrdersError(error.message || "Unable to load orders.");
      } finally {
        setOrdersLoading(false);
      }
    };

    fetchOrders();
  }, []);

  const totalSpent = orders.reduce(
    (total, order) => total + Number(order.total || 0),
    0,
  );

  const lastOrder =
    orders.length > 0
      ? [...orders].sort(
          (a, b) => new Date(b.created_at) - new Date(a.created_at),
        )[0]
      : null;

  const formatPrice = (price) =>
    `₹${Number(price || 0).toLocaleString("en-IN")}`;

  const handleChange = (e) => {
    setProfile({
      ...profile,
      [e.target.name]: e.target.value,
    });

    setSaved(false);
  };

  const handleSave = (e) => {
    e.preventDefault();

    localStorage.setItem("TheCozyStitchProfile", JSON.stringify(profile));

    setSaved(true);
  };

  const initials = profile.fullName
    ? profile.fullName
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((word) => word[0])
        .join("")
        .toUpperCase()
    : "CS";

  const fields = [
    "fullName",
    "email",
    "phone",
    "address",
    "city",
    "state",
    "pincode",
  ];

  const completedFields = fields.filter(
    (field) => String(profile[field] || "").trim() !== "",
  ).length;

  const completion = Math.round((completedFields / fields.length) * 100);

  return (
    <main className="profile-page">
      <Link to="/" className="profile-back">
        <ArrowLeft size={16} />
        BACK TO HOME
      </Link>

      <motion.div
        className="profile-heading"
        initial={{ opacity: 0, y: 25 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <span>YOUR PERSONAL SPACE</span>

        <h1>
          My <i>Account.</i>
        </h1>

        <p>Everything beautiful, all in one place.</p>
      </motion.div>

      {/* ACCOUNT OVERVIEW */}

      <motion.div
        className="profile-overview"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
      >
        <div className="overview-card">
          <Package size={22} />
          <div>
            <strong>{ordersLoading ? "..." : orders.length}</strong>
            <span>TOTAL ORDERS</span>
          </div>
        </div>

        <div className="overview-card">
          <IndianRupee size={22} />
          <div>
            <strong>{ordersLoading ? "..." : formatPrice(totalSpent)}</strong>
            <span>TOTAL ORDER VALUE</span>
          </div>
        </div>

        <div className="overview-card">
          <ShoppingBag size={22} />
          <div>
            <strong>
              {ordersLoading
                ? "Loading..."
                : lastOrder?.order_number
                  ? `#${lastOrder.order_number}`
                  : "No orders yet"}
            </strong>
            <span>LAST ORDER</span>
          </div>
        </div>
      </motion.div>

      {ordersError && <p className="profile-saved-message">{ordersError}</p>}

      <div className="profile-layout">
        {/* PROFILE SIDEBAR */}

        <motion.section
          className="profile-sidebar"
          initial={{ opacity: 0, x: -25 }}
          animate={{ opacity: 1, x: 0 }}
        >
          <div className="profile-avatar">{initials}</div>

          <h2>{profile.fullName || "Welcome to The Cozy Stitch"}</h2>

          <p>{profile.email || "A little world of handmade happiness"}</p>

          <div className="profile-completion">
            <div className="completion-heading">
              <span>PROFILE COMPLETION</span>
              <strong>{completion}%</strong>
            </div>

            <div className="completion-track">
              <motion.div
                className="completion-fill"
                initial={{ width: 0 }}
                animate={{ width: `${completion}%` }}
                transition={{ duration: 0.8 }}
              />
            </div>

            <small>
              {completion === 100
                ? "Your profile is complete!"
                : "Complete your details for a better experience."}
            </small>
          </div>

          <div className="profile-stat">
            <Package size={20} />

            <div>
              <strong>{ordersLoading ? "..." : orders.length}</strong>
              <span>YOUR ORDERS</span>
            </div>
          </div>

          <Link to="/orders" className="profile-orders-link">
            VIEW ORDER HISTORY
            <ArrowRight size={15} />
          </Link>
        </motion.section>

        {/* PROFILE FORM */}

        <motion.section
          className="profile-form-card"
          initial={{ opacity: 0, x: 25 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.15 }}
        >
          <div className="profile-form-heading">
            <span>ACCOUNT SETTINGS</span>
            <h2>Personal Details</h2>
            <p>Keep your information up to date.</p>
          </div>

          <form onSubmit={handleSave}>
            <label>
              FULL NAME
              <div className="profile-input">
                <UserRound size={17} />

                <input
                  name="fullName"
                  value={profile.fullName}
                  onChange={handleChange}
                  placeholder="Your full name"
                  required
                />
              </div>
            </label>

            <label>
              EMAIL ADDRESS
              <div className="profile-input">
                <Mail size={17} />

                <input
                  type="email"
                  name="email"
                  value={profile.email}
                  onChange={handleChange}
                  placeholder="Your email"
                  required
                />
              </div>
            </label>

            <label>
              PHONE NUMBER
              <div className="profile-input">
                <Phone size={17} />

                <input
                  type="tel"
                  name="phone"
                  value={profile.phone}
                  onChange={handleChange}
                  placeholder="10-digit mobile number"
                  pattern="[6-9][0-9]{9}"
                  maxLength="10"
                />
              </div>
            </label>

            <label>
              DELIVERY ADDRESS
              <div className="profile-input">
                <MapPin size={17} />

                <input
                  name="address"
                  value={profile.address}
                  onChange={handleChange}
                  placeholder="House number, street"
                />
              </div>
            </label>

            <div className="profile-form-row">
              <label>
                CITY
                <input
                  name="city"
                  value={profile.city}
                  onChange={handleChange}
                  placeholder="City"
                />
              </label>

              <label>
                STATE
                <input
                  name="state"
                  value={profile.state}
                  onChange={handleChange}
                  placeholder="State"
                />
              </label>
            </div>

            <label>
              PINCODE
              <input
                name="pincode"
                value={profile.pincode}
                onChange={handleChange}
                placeholder="6-digit pincode"
                pattern="[0-9]{6}"
                maxLength="6"
              />
            </label>

            <button type="submit" className="profile-save-btn">
              <Save size={16} />
              SAVE CHANGES
            </button>

            <AnimatePresence>
              {saved && (
                <motion.p
                  className="profile-saved-message"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                >
                  <CheckCircle2 size={16} />
                  Your profile has been saved successfully.
                </motion.p>
              )}
            </AnimatePresence>
          </form>
        </motion.section>
      </div>

      {/* LAST ORDER */}

      {lastOrder && (
        <motion.section
          className="profile-last-order"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <div>
            <span>
              <Sparkles size={14} />
              YOUR LATEST PURCHASE
            </span>

            <h2>Your little piece of handmade happiness is on its way.</h2>

            <p>
              Order #{lastOrder.order_number} ·{" "}
              {lastOrder.status || "Pending Payment"}
            </p>
          </div>

          <Link to="/orders">
            VIEW DETAILS <ArrowRight size={15} />
          </Link>
        </motion.section>
      )}
    </main>
  );
}

export default Profile;