
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  ShoppingBag,
  MapPin,
  CalendarDays,
  User,
  Mail,
  Phone,
  Gift,
  CreditCard,
  Banknote,
  CheckCircle2,
} from "lucide-react";

import "../styles/Checkout.css";

const API_URL = "http://localhost:5000/api";

const getToday = () => {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

function Checkout() {
  const navigate = useNavigate();

  const user = (() => {
    try {
      return JSON.parse(localStorage.getItem("user") || "null");
    } catch {
      return null;
    }
  })();

  const token =
    localStorage.getItem("token") ||
    localStorage.getItem("authToken") ||
    localStorage.getItem("TheCozyStitchToken");

  const isLoggedIn = Boolean(user && token);

  const [cart] = useState(() => {
    try {
      return JSON.parse(
        localStorage.getItem("TheCozyStitchCart") || "[]"
      );
    } catch {
      return [];
    }
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");

  const [paymentMethod, setPaymentMethod] = useState("stripe");

  const [formData, setFormData] = useState({
    fullName: user?.name || user?.fullName || "",
    email: user?.email || "",
    phone: user?.phone || "",
    address: "",
    city: "",
    state: "",
    pincode: "",
    deliveryDate: "",
    message: "",
  });

  const handleChange = (e) => {
    setFormData((previous) => ({
      ...previous,
      [e.target.name]: e.target.value,
    }));
  };

  const getUnitPrice = (item) =>
    Number(item.price || 0) +
    Number(item.giftAddonPrice || 0);

  const getOriginalUnitPrice = (item) =>
    Number(item.oldPrice || item.price || 0) +
    Number(item.giftAddonPrice || 0);

  const subtotal = cart.reduce(
    (total, item) =>
      total +
      getUnitPrice(item) * Number(item.quantity || 1),
    0
  );

  const originalTotal = cart.reduce(
    (total, item) =>
      total +
      getOriginalUnitPrice(item) *
        Number(item.quantity || 1),
    0
  );

  const savings = Math.max(0, originalTotal - subtotal);

  const formatPrice = (price) =>
    `₹${Number(price).toLocaleString("en-IN")}`;

  const handleAuthError = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("authToken");
    localStorage.removeItem("TheCozyStitchToken");
    localStorage.removeItem("user");

    window.dispatchEvent(new Event("authChanged"));

    navigate("/login", {
      state: { from: "/checkout" },
    });
  };

  // ==========================================
  // PLACE ORDER
  // ==========================================

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!isLoggedIn) {
      navigate("/login", {
        state: { from: "/checkout" },
      });
      return;
    }

    if (cart.length === 0) {
      alert("Your shopping bag is empty!");
      navigate("/");
      return;
    }

    setIsSubmitting(true);
    setSubmitError("");

    try {
      // STEP 1: CREATE ORDER IN MYSQL

      const orderResponse = await fetch(
        `${API_URL}/orders`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            customer: formData,
            items: cart,
            subtotal,
            savings,
            total: subtotal,
            paymentMethod,
          }),
        }
      );

      const orderResult = await orderResponse.json();

      if (
        orderResponse.status === 401 ||
        orderResponse.status === 403
      ) {
        handleAuthError();
        return;
      }

      if (!orderResponse.ok) {
        throw new Error(
          orderResult.message ||
            "Unable to create your order."
        );
      }

      if (!orderResult.orderId) {
        throw new Error(
          "Order was created, but the server did not return an order ID."
        );
      }

      // ==========================================
      // STEP 2: CASH ON DELIVERY
      // ==========================================

      if (paymentMethod === "cod") {
        navigate(
          `/order-success?order_id=${orderResult.orderId}&method=cod`,
          { replace: true }
        );

        return;
      }

      // ==========================================
      // STEP 3: STRIPE ONLINE PAYMENT
      // ==========================================

      const paymentResponse = await fetch(
        `${API_URL}/payments/create-checkout-session`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            orderId: orderResult.orderId,
          }),
        }
      );

      const paymentResult = await paymentResponse.json();

      if (
        paymentResponse.status === 401 ||
        paymentResponse.status === 403
      ) {
        handleAuthError();
        return;
      }

      if (!paymentResponse.ok) {
        throw new Error(
          paymentResult.message ||
            "Unable to start payment. Please try again."
        );
      }

      if (!paymentResult.url) {
        throw new Error(
          "Stripe did not return a checkout URL."
        );
      }

      // STEP 4: REDIRECT TO STRIPE

      window.location.assign(paymentResult.url);
    } catch (error) {
      console.error("Checkout error:", error);

      setSubmitError(
        error.message ||
          "Something went wrong. Please try again."
      );

      setIsSubmitting(false);
    }
  };

  // ==========================================
  // LOGIN REQUIRED
  // ==========================================

  if (!isLoggedIn) {
    return (
      <main className="checkout-empty">
        <User size={45} strokeWidth={1} />

        <h2>A little login before checkout.</h2>

        <p>
          Please sign in or create an account before placing
          your handmade order.
        </p>

        <Link
          to="/login"
          state={{ from: "/checkout" }}
          className="checkout-back-btn"
        >
          SIGN IN TO CONTINUE <ArrowRight size={16} />
        </Link>

        <p style={{ marginTop: "18px" }}>
          <Link to="/register">Create an account</Link>
        </p>
      </main>
    );
  }

  // ==========================================
  // EMPTY CART
  // ==========================================

  if (cart.length === 0) {
    return (
      <main className="checkout-empty">
        <ShoppingBag size={45} strokeWidth={1} />

        <h2>Your bag is waiting for something lovely.</h2>

        <p>
          Explore our handmade crochet pieces and find a little
          something made with love.
        </p>

        <Link to="/shop" className="checkout-back-btn">
          Explore Our Creations <ArrowRight size={16} />
        </Link>
      </main>
    );
  }

  // ==========================================
  // CHECKOUT PAGE
  // ==========================================

  return (
    <main className="checkout-page">
      <header className="checkout-header">
        <Link to="/cart" className="checkout-back">
          <ArrowLeft size={16} />
          BACK TO BAG
        </Link> 

        <span className="checkout-secure">
          <ShoppingBag size={15} />
          CHECKOUT
        </span>
      </header>

      <section className="checkout-heading">
        <motion.p
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
        >
          HANDMADE WITH LOVE, JUST FOR YOU
        </motion.p>

        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
        >
          Almost Yours<span>.</span>
        </motion.h1>

        <p>
          A few little details before your handmade treasures
          head your way.
        </p>
      </section>

      <form
        className="checkout-layout"
        onSubmit={handleSubmit}
      >
        <section className="checkout-form-section">
          {/* CONTACT INFORMATION */}

          <div className="checkout-section-title">
            <span>01</span>
            <div>
              <h2>Contact Information</h2>
              <p>Who should we contact about your order?</p>
            </div>
          </div>

          <div className="checkout-input-grid">
            <div className="checkout-field full-width">
              <label>
                <User size={14} /> FULL NAME
              </label>

              <input
                type="text"
                name="fullName"
                placeholder="Enter your full name"
                value={formData.fullName}
                onChange={handleChange}
                autoComplete="name"
                required
              />
            </div>

            <div className="checkout-field">
              <label>
                <Mail size={14} /> EMAIL ADDRESS
              </label>

              <input
                type="email"
                name="email"
                placeholder="your@email.com"
                value={formData.email}
                onChange={handleChange}
                autoComplete="email"
                required
              />
            </div>

            <div className="checkout-field">
              <label>
                <Phone size={14} /> PHONE NUMBER
              </label>

              <input
                type="tel"
                name="phone"
                placeholder="10-digit mobile number"
                value={formData.phone}
                onChange={handleChange}
                pattern="[6-9][0-9]{9}"
                maxLength="10"
                autoComplete="tel"
                required
              />
            </div>
          </div>

          {/* DELIVERY DETAILS */}

          <div className="checkout-section-title address-title">
            <span>02</span>
            <div>
              <h2>Delivery Details</h2>
              <p>
                Where should we send your handmade pieces?
              </p>
            </div>
          </div>

          <div className="checkout-input-grid">
            <div className="checkout-field full-width">
              <label>
                <MapPin size={14} /> STREET ADDRESS
              </label>

              <textarea
                name="address"
                placeholder="House number, street, area..."
                value={formData.address}
                onChange={handleChange}
                autoComplete="street-address"
                required
              />
            </div>

            <div className="checkout-field">
              <label>CITY</label>

              <input
                type="text"
                name="city"
                placeholder="City"
                value={formData.city}
                onChange={handleChange}
                autoComplete="address-level2"
                required
              />
            </div>

            <div className="checkout-field">
              <label>STATE</label>

              <input
                type="text"
                name="state"
                placeholder="State"
                value={formData.state}
                onChange={handleChange}
                autoComplete="address-level1"
                required
              />
            </div>

            <div className="checkout-field full-width">
              <label>PINCODE</label>

              <input
                type="text"
                name="pincode"
                placeholder="6-digit pincode"
                value={formData.pincode}
                onChange={handleChange}
                pattern="[0-9]{6}"
                maxLength="6"
                autoComplete="postal-code"
                required
              />
            </div>
          </div>

          {/* DELIVERY PREFERENCE */}

          <div className="checkout-section-title address-title">
            <span>03</span>
            <div>
              <h2>Delivery Preference</h2>
              <p>Tell us your preferred delivery date.</p>
            </div>
          </div>

          <div className="checkout-field">
            <label>
              <CalendarDays size={14} />
              PREFERRED DELIVERY DATE
            </label>

            <input
              type="date"
              name="deliveryDate"
              min={getToday()}
              value={formData.deliveryDate}
              onChange={handleChange}
              required
            />
          </div>

          {/* ORDER NOTE */}

          <div className="checkout-section-title address-title">
            <span>04</span>
            <div>
              <h2>A Little Note</h2>
              <p>
                Anything else we should know about your order?
              </p>
            </div>
          </div>

          <div className="checkout-field">
            <label>ORDER NOTE (OPTIONAL)</label>

            <textarea
              name="message"
              placeholder="Share any special instructions with us..."
              value={formData.message}
              onChange={handleChange}
            />
          </div>
        </section>

        {/* ORDER SUMMARY */}

        <aside className="checkout-summary">
          <span className="summary-eyebrow">
            MADE WITH LOVE
          </span>

          <h2>Your Order</h2>

          <div className="checkout-products">
            {cart.map((item, index) => {
              const quantity = Number(item.quantity || 1);
              const giftAddon = Number(
                item.giftAddonPrice || 0
              );

              const itemTotal =
                getUnitPrice(item) * quantity;

              return (
                <div
                  className="checkout-product"
                  key={
                    item.cartItemId ||
                    `${item.id}-${item.color}-${index}`
                  }
                >
                  <div className="checkout-product-image">
                    <img src={item.image} alt={item.name} />
                    <span>{quantity}</span>
                  </div>

                  <div className="checkout-product-info">
                    <h3>{item.name}</h3>

                    <p>
                      Colour: {item.color || "Original"}
                    </p>

                    <strong>
                      {formatPrice(itemTotal)}
                    </strong>

                    {giftAddon > 0 && (
                      <p className="checkout-gift-addon">
                        Gift extras:{" "}
                        {formatPrice(giftAddon * quantity)}
                      </p>
                    )}

                    {item.recipientName && (
                      <div className="checkout-gift-details">
                        <p>
                          <Gift size={13} />
                          Personalised Gift
                        </p>

                        <span>
                          Recipient: {item.recipientName}
                        </span>

                        {item.giftOccasion && (
                          <span>
                            Occasion: {item.giftOccasion}
                          </span>
                        )}

                        {item.giftMessage && (
                          <span>
                            Gift message: {item.giftMessage}
                          </span>
                        )}

                        {item.greetingCard && (
                          <span>
                            Card: {item.greetingCard}
                          </span>
                        )}

                        {item.wrapping && (
                          <span>
                            Wrapping: {item.wrapping}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="checkout-summary-divider"></div>

          <div className="checkout-price-row">
            <span>Subtotal</span>
            <span>{formatPrice(subtotal)}</span>
          </div>

          <div className="checkout-price-row">
            <span>Delivery</span>
            <span className="free-text">FREE</span>
          </div>

          {savings > 0 && (
            <div className="checkout-price-row savings-text">
              <span>Your Savings</span>
              <span>-{formatPrice(savings)}</span>
            </div>
          )}

          <div className="checkout-summary-divider"></div>

          <div className="checkout-total">
            <span>Total</span>
            <strong>{formatPrice(subtotal)}</strong>
          </div>

          <p className="checkout-tax-note">
            Inclusive of applicable taxes
          </p>

          {/* PAYMENT METHOD */}

          <div className="checkout-payment-section">
            <h3>05 · Payment Method</h3>

            <p>Choose how you would like to pay.</p>

            <label
              className={`checkout-payment-option ${
                paymentMethod === "stripe" ? "selected" : ""
              }`}
            >
              <input
                type="radio"
                name="paymentMethod"
                value="stripe"
                checked={paymentMethod === "stripe"}
                onChange={() => setPaymentMethod("stripe")}
              />

              <CreditCard size={21} />

              <span>
                <strong>Pay Online</strong>
                <small>
                  Secure payment through Stripe
                </small>
              </span>

              {paymentMethod === "stripe" && (
                <CheckCircle2 size={18} />
              )}
            </label>

            <label
              className={`checkout-payment-option ${
                paymentMethod === "cod" ? "selected" : ""
              }`}
            >
              <input
                type="radio"
                name="paymentMethod"
                value="cod"
                checked={paymentMethod === "cod"}
                onChange={() => setPaymentMethod("cod")}
              />

              <Banknote size={21} />

              <span>
                <strong>Cash on Delivery</strong>
                <small>
                  Pay when your order arrives
                </small>
              </span>

              {paymentMethod === "cod" && (
                <CheckCircle2 size={18} />
              )}
            </label>
          </div>

          {paymentMethod === "cod" && (
            <p className="checkout-cod-note">
              You will pay {formatPrice(subtotal)} when your
              order is delivered. No online payment is required
              now.
            </p>
          )}

          {submitError && (
            <p className="checkout-error">
              {submitError}
            </p>
          )}

          <button
            type="submit"
            className="checkout-place-order"
            disabled={isSubmitting}
          >
            {isSubmitting
              ? "PLACING YOUR ORDER..."
              : paymentMethod === "cod"
                ? "PLACE ORDER"
                : "PROCEED TO PAYMENT"}

            {!isSubmitting && <ArrowRight size={17} />}
          </button>

          <p className="checkout-note">
            ✦ Every stitch is made with care. Every order is
            packed with love.
          </p>
        </aside>
      </form>
    </main>
  );
}

export default Checkout;
