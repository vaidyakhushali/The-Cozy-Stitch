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
  Tag,
  X,
  AlertCircle,
} from "lucide-react";

import { API_BASE_URL } from "../config/api";
import "../styles/Checkout.css";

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
      return JSON.parse(localStorage.getItem("TheCozyStitchCart") || "[]");
    } catch {
      return [];
    }
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});

  const [paymentMethod, setPaymentMethod] = useState("stripe");

  const [couponCode, setCouponCode] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [couponMessage, setCouponMessage] = useState("");
  const [couponError, setCouponError] = useState("");
  const [isValidatingCoupon, setIsValidatingCoupon] = useState(false);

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

  //*==========================================
  //* HANDLE INPUT CHANGES
  //*==========================================

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));

    if (fieldErrors[name]) {
      setFieldErrors((previous) => ({
        ...previous,
        [name]: "",
      }));
    }

    if (name === "email") {
      setAppliedCoupon(null);
      setCouponMessage("");
      setCouponError("");
    }
  };

  //*==========================================
  //* FIELD VALIDATION
  //*==========================================

  const validateCheckout = () => {
    const errors = {};

    if (!formData.fullName.trim()) {
      errors.fullName = "Please enter your full name.";
    } else if (formData.fullName.trim().length < 2) {
      errors.fullName = "Name must contain at least 2 characters.";
    }

    if (!formData.email.trim()) {
      errors.email = "Please enter your email address.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
      errors.email = "Please enter a valid email address.";
    }

    if (!formData.phone.trim()) {
      errors.phone = "Please enter your mobile number.";
    } else if (!/^[6-9][0-9]{9}$/.test(formData.phone.trim())) {
      errors.phone = "Please enter a valid 10-digit mobile number.";
    }

    if (!formData.address.trim()) {
      errors.address = "Please enter your complete delivery address.";
    } else if (formData.address.trim().length < 5) {
      errors.address = "Please enter a more detailed address.";
    }

    if (!formData.city.trim()) {
      errors.city = "Please enter your city.";
    }

    if (!formData.state.trim()) {
      errors.state = "Please enter your state.";
    }

    if (!formData.pincode.trim()) {
      errors.pincode = "Please enter your pincode.";
    } else if (!/^[0-9]{6}$/.test(formData.pincode.trim())) {
      errors.pincode = "Please enter a valid 6-digit pincode.";
    }

    if (!formData.deliveryDate) {
      errors.deliveryDate = "Please select your preferred delivery date.";
    } else if (formData.deliveryDate < getToday()) {
      errors.deliveryDate = "Please select today or a future date.";
    }

    setFieldErrors(errors);

    return Object.keys(errors).length === 0;
  };

  //*==========================================
  //* FIELD ERROR COMPONENT
  //*==========================================

  const renderFieldError = (field) => {
    if (!fieldErrors[field]) return null;

    return (
      <p className="checkout-field-error" role="alert">
        <AlertCircle size={14} />
        <span>{fieldErrors[field]}</span>
      </p>
    );
  };

  //*==========================================
  //* COUPON INPUT
  //*==========================================

  const handleCouponChange = (e) => {
    setCouponCode(e.target.value.toUpperCase());
    setAppliedCoupon(null);
    setCouponMessage("");
    setCouponError("");
  };

  //*==========================================
  //* PRICE CALCULATIONS
  //*==========================================

  const getUnitPrice = (item) =>
    Number(item.price || 0) + Number(item.giftAddonPrice || 0);

  const getOriginalUnitPrice = (item) =>
    Number(item.oldPrice || item.price || 0) + Number(item.giftAddonPrice || 0);

  const subtotal = cart.reduce(
    (total, item) => total + getUnitPrice(item) * Number(item.quantity || 1),
    0,
  );

  const originalTotal = cart.reduce(
    (total, item) =>
      total + getOriginalUnitPrice(item) * Number(item.quantity || 1),
    0,
  );

  const savings = Math.max(0, originalTotal - subtotal);

  const couponDiscount = appliedCoupon
    ? Number(appliedCoupon.discount || 0)
    : 0;

  const payableTotal = Math.max(0, subtotal - couponDiscount);

  const formatPrice = (price) =>
    `₹${Number(price).toLocaleString("en-IN", {
      maximumFractionDigits: 2,
    })}`;

  //*==========================================
  //* AUTHENTICATION ERROR
  //*==========================================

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

  //*==========================================
  //* APPLY NEWSLETTER COUPON
  //*==========================================

  const handleApplyCoupon = async () => {
    const normalizedCoupon = couponCode.trim().toUpperCase();
    const normalizedEmail = formData.email.trim().toLowerCase();

    setCouponMessage("");
    setCouponError("");
    setAppliedCoupon(null);

    if (!normalizedCoupon) {
      setCouponError("Please enter your coupon code.");
      return;
    }

    if (!normalizedEmail) {
      setCouponError("Please enter your email address first.");
      return;
    }

    if (subtotal < 499) {
      setCouponError("Your order must be at least ₹499 to use this coupon.");
      return;
    }

    setIsValidatingCoupon(true);

    try {
      const response = await fetch(`${API_BASE_URL}/orders/validate-coupon`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          couponCode: normalizedCoupon,
          email: normalizedEmail,
          subtotal,
        }),
      });

      const result = await response.json();

      if (response.status === 401 || response.status === 403) {
        handleAuthError();
        return;
      }

      if (!response.ok || !result.valid) {
        throw new Error(result.message || "Invalid coupon code.");
      }

      setAppliedCoupon({
        couponCode: result.couponCode,
        discount: Number(result.discount),
      });

      setCouponCode(result.couponCode);
      setCouponMessage(result.message || "Coupon applied successfully!");
    } catch (error) {
      console.error("Coupon validation error:", error);

      setCouponError(error.message || "Unable to apply coupon.");
    } finally {
      setIsValidatingCoupon(false);
    }
  };

  //*==========================================
  //* REMOVE APPLIED COUPON
  //*==========================================

  const handleRemoveCoupon = () => {
    setAppliedCoupon(null);
    setCouponCode("");
    setCouponMessage("");
    setCouponError("");
  };

  //*==========================================
  //* PLACE ORDER
  //*==========================================

  const handleSubmit = async (e) => {
    e.preventDefault();

    setSubmitError("");

    if (!validateCheckout()) {
      const firstInvalidField = document.querySelector(
        ".checkout-field .input-error",
      );

      if (firstInvalidField) {
        firstInvalidField.scrollIntoView({
          behavior: "smooth",
          block: "center",
        });

        firstInvalidField.focus({ preventScroll: true });
      }

      return;
    }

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

    if (couponCode.trim() && !appliedCoupon) {
      setSubmitError("Please apply your coupon before placing the order.");
      return;
    }

    setIsSubmitting(true);

    try {
      //* STEP 1: CREATE ORDER IN MYSQL

      const orderResponse = await fetch(`${API_BASE_URL}/orders`, {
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
          total: payableTotal,
          paymentMethod,
          couponCode: appliedCoupon?.couponCode || "",
        }),
      });

      const orderResult = await orderResponse.json();

      if (orderResponse.status === 401 || orderResponse.status === 403) {
        handleAuthError();
        return;
      }

      if (!orderResponse.ok) {
        throw new Error(orderResult.message || "Unable to create your order.");
      }

      if (!orderResult.orderId) {
        throw new Error(
          "Order was created, but the server did not return an order ID.",
        );
      }

      //* STEP 2: CASH ON DELIVERY

      if (paymentMethod === "cod") {
        navigate(`/order-success?order_id=${orderResult.orderId}&method=cod`, {
          replace: true,
        });

        return;
      }

      //* STEP 3: STRIPE ONLINE PAYMENT

      const paymentResponse = await fetch(
        `${API_BASE_URL}/payments/create-checkout-session`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            orderId: orderResult.orderId,
          }),
        },
      );

      const paymentResult = await paymentResponse.json();

      if (paymentResponse.status === 401 || paymentResponse.status === 403) {
        handleAuthError();
        return;
      }

      if (!paymentResponse.ok) {
        throw new Error(
          paymentResult.message || "Unable to start payment. Please try again.",
        );
      }

      if (!paymentResult.url) {
        throw new Error("Stripe did not return a checkout URL.");
      }

      //* STEP 4: REDIRECT TO STRIPE

      window.location.assign(paymentResult.url);
    } catch (error) {
      console.error("Checkout error:", error);

      setSubmitError(
        error.message || "Something went wrong. Please try again.",
      );

      setIsSubmitting(false);
    }
  };

  //*==========================================
  //* LOGIN REQUIRED
  //*==========================================

  if (!isLoggedIn) {
    return (
      <main className="checkout-empty">
        <User size={45} strokeWidth={1} />

        <h2>A little login before checkout.</h2>

        <p>
          Please sign in or create an account before placing your handmade
          order.
        </p>

        <Link
          to="/login"
          state={{ from: "/checkout" }}
          className="checkout-back-btn"
        >
          SIGN IN TO CONTINUE <ArrowRight size={16} />
        </Link>

        <Link
          to="/register"
          state={{ from: "/checkout" }}
          className="checkout-back-btn"
        >
          CREATE ACCOUNT <ArrowRight size={16} />
        </Link>
      </main>
    );
  }

  //*==========================================
  //* EMPTY CART
  //*==========================================

  if (cart.length === 0) {
    return (
      <main className="checkout-empty">
        <ShoppingBag size={45} strokeWidth={1} />

        <h2>Your bag is waiting for something lovely.</h2>

        <p>
          Explore our handmade crochet pieces and find a little something made
          with love.
        </p>

        <Link to="/shop" className="checkout-back-btn">
          Explore Our Creations <ArrowRight size={16} />
        </Link>
      </main>
    );
  }

  //*==========================================
  //* CHECKOUT PAGE
  //*==========================================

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
          A few little details before your handmade treasures head your way.
        </p>
      </section>

      <form className="checkout-layout" onSubmit={handleSubmit} noValidate>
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
                className={fieldErrors.fullName ? "input-error" : ""}
                aria-invalid={Boolean(fieldErrors.fullName)}
                aria-describedby={
                  fieldErrors.fullName ? "error-fullName" : undefined
                }
              />

              {renderFieldError("fullName")}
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
                className={fieldErrors.email ? "input-error" : ""}
                aria-invalid={Boolean(fieldErrors.email)}
                aria-describedby={fieldErrors.email ? "error-email" : undefined}
              />

              {renderFieldError("email")}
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
                className={fieldErrors.phone ? "input-error" : ""}
                aria-invalid={Boolean(fieldErrors.phone)}
                aria-describedby={fieldErrors.phone ? "error-phone" : undefined}
              />

              {renderFieldError("phone")}
            </div>
          </div>

          {/* DELIVERY DETAILS */}

          <div className="checkout-section-title address-title">
            <span>02</span>

            <div>
              <h2>Delivery Details</h2>
              <p>Where should we send your handmade pieces?</p>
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
                className={fieldErrors.address ? "input-error" : ""}
                aria-invalid={Boolean(fieldErrors.address)}
                aria-describedby={
                  fieldErrors.address ? "error-address" : undefined
                }
              />

              {renderFieldError("address")}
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
                className={fieldErrors.city ? "input-error" : ""}
                aria-invalid={Boolean(fieldErrors.city)}
                aria-describedby={fieldErrors.city ? "error-city" : undefined}
              />

              {renderFieldError("city")}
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
                className={fieldErrors.state ? "input-error" : ""}
                aria-invalid={Boolean(fieldErrors.state)}
                aria-describedby={fieldErrors.state ? "error-state" : undefined}
              />

              {renderFieldError("state")}
            </div>

            <div className="checkout-field full-width">
              <label>PINCODE</label>

              <input
                type="text"
                name="pincode"
                placeholder="6-digit pincode"
                value={formData.pincode}
                onChange={handleChange}
                maxLength="6"
                autoComplete="postal-code"
                inputMode="numeric"
                className={fieldErrors.pincode ? "input-error" : ""}
                aria-invalid={Boolean(fieldErrors.pincode)}
                aria-describedby={
                  fieldErrors.pincode ? "error-pincode" : undefined
                }
              />

              {renderFieldError("pincode")}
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
              className={fieldErrors.deliveryDate ? "input-error" : ""}
              aria-invalid={Boolean(fieldErrors.deliveryDate)}
              aria-describedby={
                fieldErrors.deliveryDate ? "error-deliveryDate" : undefined
              }
            />

            {renderFieldError("deliveryDate")}
          </div>

          {/* ORDER NOTE */}

          <div className="checkout-section-title address-title">
            <span>04</span>

            <div>
              <h2>A Little Note</h2>
              <p>Anything else we should know about your order?</p>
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
          <span className="summary-eyebrow">MADE WITH LOVE</span>

          <h2>Your Order</h2>

          <div className="checkout-products">
            {cart.map((item, index) => {
              const quantity = Number(item.quantity || 1);
              const giftAddon = Number(item.giftAddonPrice || 0);

              const itemTotal = getUnitPrice(item) * quantity;

              return (
                <div
                  className="checkout-product"
                  key={item.cartItemId || `${item.id}-${item.color}-${index}`}
                >
                  <div className="checkout-product-image">
                    <img src={item.image} alt={item.name} />
                    <span>{quantity}</span>
                  </div>

                  <div className="checkout-product-info">
                    <h3>{item.name}</h3>

                    <p>Colour: {item.color || "Original"}</p>

                    <strong>{formatPrice(itemTotal)}</strong>

                    {giftAddon > 0 && (
                      <p className="checkout-gift-addon">
                        Gift extras: {formatPrice(giftAddon * quantity)}
                      </p>
                    )}

                    {item.recipientName && (
                      <div className="checkout-gift-details">
                        <p>
                          <Gift size={13} />
                          Personalised Gift
                        </p>

                        <span>Recipient: {item.recipientName}</span>

                        {item.giftOccasion && (
                          <span>Occasion: {item.giftOccasion}</span>
                        )}

                        {item.giftMessage && (
                          <span>Gift message: {item.giftMessage}</span>
                        )}

                        {item.greetingCard && (
                          <span>Card: {item.greetingCard}</span>
                        )}

                        {item.wrapping && (
                          <span>Wrapping: {item.wrapping}</span>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* NEWSLETTER COUPON */}

          <div className="checkout-coupon-field checkout-field">
            <label htmlFor="checkout-coupon-code">
              <Tag size={14} /> NEWSLETTER COUPON
            </label>

            <div className="checkout-coupon-input">
              <input
                id="checkout-coupon-code"
                type="text"
                value={couponCode}
                onChange={handleCouponChange}
                placeholder="Enter your personal coupon code"
                maxLength={40}
                autoComplete="off"
                spellCheck="false"
                disabled={isSubmitting || isValidatingCoupon}
              />

              {!appliedCoupon ? (
                <button
                  type="button"
                  className="checkout-apply-coupon"
                  onClick={handleApplyCoupon}
                  disabled={isSubmitting || isValidatingCoupon}
                >
                  {isValidatingCoupon ? "CHECKING..." : "APPLY"}
                </button>
              ) : (
                <button
                  type="button"
                  className="checkout-remove-coupon"
                  onClick={handleRemoveCoupon}
                  disabled={isSubmitting}
                  aria-label="Remove coupon"
                >
                  <X size={17} />
                </button>
              )}
            </div>

            <p className="checkout-tax-note">
              Enter the unique code sent to your newsletter email. Your checkout
              email must match your subscribed email.
            </p>

            {couponMessage && (
              <p className="checkout-coupon-success">
                <CheckCircle2 size={15} />
                {couponMessage}
              </p>
            )}

            {couponError && (
              <p className="checkout-coupon-error">{couponError}</p>
            )}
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

          {appliedCoupon && (
            <div className="checkout-price-row checkout-coupon-discount">
              <span>Newsletter Discount (10%)</span>
              <span>-{formatPrice(couponDiscount)}</span>
            </div>
          )}

          <div className="checkout-summary-divider"></div>

          <div className="checkout-total">
            <span>Total</span>
            <strong>{formatPrice(payableTotal)}</strong>
          </div>

          <p className="checkout-tax-note">Inclusive of applicable taxes</p>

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
                <small>Secure payment through Stripe</small>
              </span>

              {paymentMethod === "stripe" && <CheckCircle2 size={18} />}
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
                <small>Pay when your order arrives</small>
              </span>

              {paymentMethod === "cod" && <CheckCircle2 size={18} />}
            </label>
          </div>

          {paymentMethod === "cod" && (
            <p className="checkout-cod-note">
              Your final payable amount, including any valid newsletter coupon
              discount, will be confirmed when your order is placed.
            </p>
          )}

          {submitError && (
            <p className="checkout-error" role="alert">
              <AlertCircle size={15} />
              {submitError}
            </p>
          )}

          <button
            type="submit"
            className="checkout-place-order"
            disabled={isSubmitting || isValidatingCoupon}
          >
            {isSubmitting
              ? "PLACING YOUR ORDER..."
              : paymentMethod === "cod"
                ? "PLACE ORDER"
                : "PROCEED TO PAYMENT"}

            {!isSubmitting && <ArrowRight size={17} />}
          </button>

          <p className="checkout-note">
            ✦ Every stitch is made with care. Every order is packed with love.
          </p>
        </aside>
      </form>
    </main>
  );
}

export default Checkout;
