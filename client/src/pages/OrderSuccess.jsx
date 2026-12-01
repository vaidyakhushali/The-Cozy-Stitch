
import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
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

const API_URL = "http://localhost:5000/api";

function OrderSuccess() {
  const [searchParams] = useSearchParams();

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let isMounted = true;

    const loadOrder = async () => {
      try {
        const sessionId = searchParams.get("session_id");
        const orderId = searchParams.get("order_id");
        const method = searchParams.get("method");

        const token =
          localStorage.getItem("token") ||
          localStorage.getItem("authToken") ||
          localStorage.getItem("TheCozyStitchToken");

        if (!token) {
          throw new Error(
            "Please log in to view your order."
          );
        }

        let verifiedOrderId = null;
        let paymentMethod = "stripe";
        let paymentStatus = "paid";
        let verifiedOrderNumber = "";

        // ==========================================
        // COD ORDER FLOW
        // ==========================================

        if (method === "cod" && orderId) {
          paymentMethod = "cod";

          verifiedOrderId = orderId;
          paymentStatus = "unpaid";
        }

        // ==========================================
        // STRIPE PAYMENT FLOW
        // ==========================================

        else if (sessionId) {
          const verifyResponse = await fetch(
            `${API_URL}/payments/verify-session`,
            {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`,
              },
              body: JSON.stringify({
                sessionId,
              }),
            }
          );

          const verifyData = await verifyResponse.json();

          if (!verifyResponse.ok) {
            throw new Error(
              verifyData.message ||
                "Unable to verify payment."
            );
          }

          if (!verifyData.verified) {
            throw new Error(
              verifyData.message ||
                "Your payment has not been confirmed yet."
            );
          }

          verifiedOrderId = verifyData.orderId;
          verifiedOrderNumber = verifyData.orderNumber || "";
          paymentMethod = "stripe";
          paymentStatus = "paid";
        } else {
          throw new Error(
            "Order information was not found. Please check My Orders."
          );
        }

        // ==========================================
        // FETCH ORDER FROM MYSQL
        // ==========================================

        const orderResponse = await fetch(
          `${API_URL}/orders/${verifiedOrderId}`,
          {
            method: "GET",
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        const orderData = await orderResponse.json();

        if (!orderResponse.ok) {
          throw new Error(
            orderData.message ||
              "Unable to load order details."
          );
        }

        const databaseOrder =
          orderData.order ||
          orderData.data?.order ||
          orderData.data ||
          orderData;

        if (
          paymentMethod === "cod" &&
          databaseOrder.payment_method &&
          databaseOrder.payment_method !== "cod"
        ) {
          throw new Error(
            "This order is not a Cash on Delivery order."
          );
        }

        const databaseItems =
          databaseOrder.items ||
          orderData.items ||
          orderData.data?.items ||
          [];

        // ==========================================
        // CUSTOMER DETAILS
        // ==========================================

        const customer = {
          fullName:
            databaseOrder.full_name ||
            databaseOrder.fullName ||
            "",
          email: databaseOrder.email || "",
          phone: databaseOrder.phone || "",
          address: databaseOrder.address || "",
          city: databaseOrder.city || "",
          state: databaseOrder.state || "",
          pincode: databaseOrder.pincode || "",
          deliveryDate:
            databaseOrder.delivery_date ||
            databaseOrder.deliveryDate ||
            "",
          message: databaseOrder.message || "",
        };

        // ==========================================
        // ORDER ITEMS
        // ==========================================

        const items = databaseItems.map((item, index) => ({
          id: item.id || item.product_id || index,
          productId: item.product_id || item.productId,
          name: item.product_name || item.name || "",
          image: item.product_image || item.image || "",
          color: item.color || "Original",
          price: Number(item.price || 0),
          quantity: Number(item.quantity || 1),

          giftAddonPrice: Number(
            item.gift_addon_price ??
              item.giftAddonPrice ??
              0
          ),

          recipientName:
            item.recipient_name ||
            item.recipientName ||
            "",

          giftOccasion:
            item.gift_occasion ||
            item.giftOccasion ||
            "",

          giftMessage:
            item.gift_message ||
            item.giftMessage ||
            "",

          greetingCard:
            item.greeting_card ||
            item.greetingCard ||
            "",

          wrapping: item.wrapping || "",
        }));

        // ==========================================
        // FINAL ORDER OBJECT
        // ==========================================

        const finalPaymentStatus =
          databaseOrder.payment_status ||
          paymentStatus;

        const verifiedOrder = {
          id: databaseOrder.id,
          orderNumber:
            databaseOrder.order_number ||
            verifiedOrderNumber ||
            "Not available",

          customer,
          items,

          subtotal: Number(databaseOrder.subtotal || 0),
          savings: Number(databaseOrder.savings || 0),
          total: Number(databaseOrder.total || 0),

          status: databaseOrder.status || "Processing",

          paymentMethod:
            databaseOrder.payment_method ||
            paymentMethod,

          paymentStatus: finalPaymentStatus,
        };

        if (!isMounted) return;

        // ==========================================
        // SAVE ORDER AND CLEAR CART
        // ==========================================

        localStorage.setItem(
          "TheCozyStitchCheckout",
          JSON.stringify(verifiedOrder)
        );

        localStorage.removeItem("TheCozyStitchCart");

        window.dispatchEvent(
          new Event("TheCozyStitchCartUpdated")
        );

        setOrder(verifiedOrder);
      } catch (err) {
        console.error("Order Confirmation Error:", err);

        if (isMounted) {
          setError(
            err.message ||
              "Something went wrong while loading your order."
          );
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    loadOrder();

    return () => {
      isMounted = false;
    };
  }, [searchParams]);

  const formatPrice = (price) =>
    `₹${Number(price || 0).toLocaleString("en-IN")}`;

  const formatDate = (date) => {
    if (!date) return "To be confirmed";

    const parsedDate = new Date(
      `${String(date).slice(0, 10)}T00:00:00`
    );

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
      Number(item.price || 0) +
      Number(item.giftAddonPrice || 0);

    return unitPrice * quantity;
  };

  const isCOD = order?.paymentMethod === "cod";

  // ==========================================
  // LOADING SCREEN
  // ==========================================

  if (loading) {
    return (
      <main className="success-page">
        <motion.div
          className="success-content success-missing"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <motion.div
            animate={{ rotate: 360 }}
            transition={{
              duration: 2,
              repeat: Infinity,
              ease: "linear",
            }}
          >
            <ShoppingBag size={42} strokeWidth={1} />
          </motion.div>

          <h2>Confirming your order</h2>

          <p>
            Please wait while we retrieve your order details.
          </p>
        </motion.div>
      </main>
    );
  }

  // ==========================================
  // ERROR SCREEN
  // ==========================================

  if (error || !order) {
    return (
      <main className="success-page">
        <div className="success-content success-missing">
          <Package size={42} strokeWidth={1} />

          <h2>Unable to load your order</h2>

          <p>
            {error ||
              "We couldn't retrieve your order details."}
          </p>

          <Link to="/orders" className="success-orders-btn">
            VIEW MY ORDERS
          </Link>

          <Link to="/shop" className="success-home-btn">
            RETURN TO SHOP <ArrowRight size={16} />
          </Link>
        </div>
      </main>
    );
  }

  const customer = order.customer || {};
  const items = order.items || [];
  const orderNumber = order.orderNumber || "Not available";
  const status = order.status || "Processing";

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
            {isCOD ? (
              <>
                Your order is
                <br />
                <span>placed.</span>
              </>
            ) : (
              <>
                Your order is
                <br />
                <span>confirmed.</span>
              </>
            )}
          </h1>

          <p className="success-description">
            {isCOD
              ? "Thank you for choosing The Cozy Stitch. Your order has been placed successfully. You can pay when your handmade treasures are delivered."
              : "Thank you for choosing The Cozy Stitch. Your payment has been verified successfully. We'll prepare your handmade treasures with care, one stitch at a time."}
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
              <strong>
                {formatDate(customer.deliveryDate)}
              </strong>
            </section>
          </div>

          <div>
            <Mail size={17} />
            <section>
              <span>EMAIL ADDRESS</span>
              <strong>
                {customer.email || "Not provided"}
              </strong>
            </section>
          </div>

          <div>
            <Phone size={17} />
            <section>
              <span>PHONE NUMBER</span>
              <strong>
                {customer.phone || "Not provided"}
              </strong>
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
              key={`${item.id}-${item.color}-${index}`}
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
                        Number(item.quantity || 1)
                    )}
                  </span>
                )}

                {item.recipientName && (
                  <div className="success-gift-details">
                    <p>
                      <Gift size={13} />
                      PERSONALIZED GIFT
                    </p>

                    <span>
                      For: {item.recipientName}
                    </span>

                    {item.giftOccasion && (
                      <span>
                        Occasion: {item.giftOccasion}
                      </span>
                    )}

                    {item.giftMessage && (
                      <span className="success-gift-message">
                        <MessageCircle size={12} />
                        {item.giftMessage}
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

        {/* PAYMENT INFORMATION */}

        <div className="success-payment-note">
          <Check size={18} />

          <p>
            {isCOD
              ? `Cash on Delivery selected. Please keep ${formatPrice(order.total)} ready when your order arrives.`
              : "Your payment has been successfully verified by Stripe. Your order is now confirmed."}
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
