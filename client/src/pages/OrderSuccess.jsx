
import { useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Check,
  Package,
  ArrowRight,
  CalendarDays,
  MapPin,
  Clock,
  Mail,
  Phone,
  ShoppingBag,
  Sparkles,
  Gift,
  MessageCircle,
} from "lucide-react";

import "../styles/OrderSuccess.css";

function OrderSuccess() {
  const [order] = useState(() =>
    JSON.parse(localStorage.getItem("fleurhollowCheckout") || "null"),
  );

  if (!order) {
    return (
      <main className="success-page">
        <div className="success-content success-missing">
          <Package size={40} strokeWidth={1} />
          <h2>No order details found</h2>
          <p>Your order information is not available on this page.</p>
          <Link to="/shop" className="success-home-btn">
            EXPLORE OUR CREATIONS <ArrowRight size={16} />
          </Link>
        </div>
      </main>
    );
  }

  const customer = order.customer || {};
  const items = order.items || [];
  const orderNumber = order.orderNumber || "Not available";
  const status = order.status || "Pending Payment";

  const formatPrice = (price) =>
    `₹${Number(price || 0).toLocaleString("en-IN")}`;

  const formatDate = (date) => {
    if (!date) return "To be confirmed";

    const parsedDate = new Date(`${date}T00:00:00`);

    if (Number.isNaN(parsedDate.getTime())) {
      return date;
    }

    return parsedDate.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  };

  const getItemTotal = (item) => {
    const quantity = Number(item.quantity || 1);
    const unitPrice =
      Number(item.price || 0) + Number(item.giftAddonPrice || 0);

    return unitPrice * quantity;
  };

  return (
    <main className="success-page">
      <motion.div
        className="success-content"
        initial={{ opacity: 0, y: 35 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8 }}
      >
        {/* SUCCESS ANIMATION */}

        <motion.div
          className="success-icon"
          initial={{ scale: 0, rotate: -45 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{
            delay: 0.3,
            type: "spring",
            stiffness: 180,
            damping: 12,
          }}
        >
          <motion.div
            animate={{
              scale: [1, 1.08, 1],
              opacity: [1, 0.8, 1],
            }}
            transition={{
              duration: 2,
              repeat: Infinity,
            }}
          >
            <Check size={34} />
          </motion.div>
        </motion.div>

        {/* CONFIRMATION MESSAGE */}

        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
        >
          <span className="success-eyebrow">
            <Sparkles size={13} />
            A LITTLE SOMETHING MADE WITH LOVE
          </span>

          <h1>
            Your order is
            <br />
            <span>confirmed.</span>
          </h1>

          <p className="success-description">
            Thank you for choosing The Cozy Stitch. Your order details
            have been received. We'll prepare your handmade treasures
            with care, one stitch at a time.
          </p>
        </motion.div>

        {/* ORDER NUMBER */}

        <motion.div
          className="order-number"
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
        >
          <span>YOUR ORDER NUMBER</span>
          <strong>#{orderNumber}</strong>
        </motion.div>

        {/* CUSTOMER DETAILS */}

        <div className="success-details">
          <div>
            <MapPin size={17} />
            <section>
              <span>DELIVERING TO</span>
              <strong>{customer.fullName || "Customer"}</strong>
              <p>
                {[
                  customer.address,
                  customer.city,
                  customer.state,
                  customer.pincode,
                ]
                  .filter(Boolean)
                  .join(", ")}
              </p>
            </section>
          </div>

          <div>
            <CalendarDays size={17} />
            <section>
              <span>PREFERRED DELIVERY DATE</span>
              <strong>{formatDate(customer.deliveryDate)}</strong>
            </section>
          </div>

          <div>
            <Mail size={17} />
            <section>
              <span>EMAIL ADDRESS</span>
              <strong>{customer.email || "Not provided"}</strong>
            </section>
          </div>

          <div>
            <Phone size={17} />
            <section>
              <span>PHONE NUMBER</span>
              <strong>{customer.phone || "Not provided"}</strong>
            </section>
          </div>

          <div>
            <Clock size={17} />
            <section>
              <span>ORDER STATUS</span>
              <strong>{status}</strong>
            </section>
          </div>
        </div>

        {/* ORDERED PRODUCTS */}

        <div className="success-items">
          <h3>YOUR HANDMADE SELECTION</h3>

          {items.map((item, index) => (
            <motion.div
              className="success-item"
              key={item.cartItemId || `${item.id}-${item.color}-${index}`}
              initial={{ opacity: 0, x: -15 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.7 + index * 0.1 }}
            >
              <img src={item.image} alt={item.name} />

              <div className="success-item-info">
                <strong>{item.name}</strong>

                <span>
                  Colour: {item.color || "Original"} · Qty{" "}
                  {item.quantity || 1}
                </span>

                {Number(item.giftAddonPrice || 0) > 0 && (
                  <span className="success-gift-price">
                    Includes gift extras:{" "}
                    {formatPrice(
                      Number(item.giftAddonPrice) *
                        Number(item.quantity || 1),
                    )}
                  </span>
                )}

                {item.recipientName && (
                  <div className="success-gift-details">
                    <p>
                      <Gift size={13} />
                      PERSONALIZED   GIFT
                    </p>

                    <span>For: {item.recipientName}</span>

                    {item.giftOccasion && (
                      <span>Occasion: {item.giftOccasion}</span>
                    )}

                    {item.giftMessage && (
                      <span className="success-gift-message">
                        <MessageCircle size={12} />
                        {item.giftMessage}
                      </span>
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

              <strong className="success-item-price">
                {formatPrice(getItemTotal(item))}
              </strong>
            </motion.div>
          ))}
        </div>

        {/* PRICE SUMMARY */}

        <div className="success-total">
          <div>
            <span>SUBTOTAL</span>
            <strong>{formatPrice(order.subtotal)}</strong>
          </div>

          {Number(order.savings) > 0 && (
            <div>
              <span>YOUR SAVINGS</span>
              <strong className="success-savings">
                -{formatPrice(order.savings)}
              </strong>
            </div>
          )}

          <div className="success-grand-total">
            <span>ORDER TOTAL</span>
            <strong>{formatPrice(order.total)}</strong>
          </div>
        </div>

        {/* PAYMENT NOTICE */}

        <div className="success-payment-note">
          <ShoppingBag size={18} />
          <p>
            Your order has been saved successfully. Payment processing
            will be available once the payment gateway is connected.
          </p>
        </div>

        {/* ACTION BUTTONS */}

        <div className="success-actions">
          <Link to="/orders" className="success-orders-btn">
            VIEW MY ORDERS
          </Link>

          <Link to="/" className="success-home-btn">
            CONTINUE EXPLORING
            <ArrowRight size={17} />
          </Link>
        </div>

        <p className="success-footer">
          HANDMADE WITH LOVE, STITCH BY STITCH
        </p>
      </motion.div>
    </main>
  );
}

export default OrderSuccess;
