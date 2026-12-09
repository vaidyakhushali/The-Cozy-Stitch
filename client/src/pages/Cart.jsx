import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  Minus,
  Plus,
  Trash2,
  ShoppingBag,
  Gift,
  MessageCircle,
} from "lucide-react";

import "../styles/Cart.css";

function Cart() {
  const navigate = useNavigate();

  const [cart, setCart] = useState(() =>
    JSON.parse(localStorage.getItem("TheCozyStitchCart") || "[]"),
  );

  const saveCart = (updatedCart) => {
    setCart(updatedCart);
    localStorage.setItem("TheCozyStitchCart", JSON.stringify(updatedCart));
    window.dispatchEvent(new Event("TheCozyStitchCartUpdated"));
  };

  const getQuantity = (item) => Number(item.quantity || 1);

  const increaseQuantity = (cartItemId, id, color) => {
    const updatedCart = cart.map((item) => {
      const matches = cartItemId
        ? item.cartItemId === cartItemId
        : item.id === id && item.color === color;

      return matches ? { ...item, quantity: getQuantity(item) + 1 } : item;
    });

    saveCart(updatedCart);
  };

  const decreaseQuantity = (cartItemId, id, color) => {
    const updatedCart = cart
      .map((item) => {
        const matches = cartItemId
          ? item.cartItemId === cartItemId
          : item.id === id && item.color === color;

        return matches ? { ...item, quantity: getQuantity(item) - 1 } : item;
      })
      .filter((item) => getQuantity(item) > 0);

    saveCart(updatedCart);
  };

  const removeItem = (cartItemId, id, color) => {
    const updatedCart = cart.filter((item) =>
      cartItemId
        ? item.cartItemId !== cartItemId
        : !(item.id === id && item.color === color),
    );

    saveCart(updatedCart);
  };

  //*PRODUCT AND GIFT PRICES

  const getUnitPrice = (item) =>
    Number(item.price || 0) + Number(item.giftAddonPrice || 0);

  const getOriginalPrice = (item) =>
    Number(item.oldPrice || item.price || 0) + Number(item.giftAddonPrice || 0);

  const itemCount = cart.reduce((count, item) => count + getQuantity(item), 0);

  const subtotal = cart.reduce(
    (total, item) => total + getUnitPrice(item) * getQuantity(item),
    0,
  );

  const originalTotal = cart.reduce(
    (total, item) => total + getOriginalPrice(item) * getQuantity(item),
    0,
  );

  const savings = Math.max(0, originalTotal - subtotal);
  const shipping = subtotal > 0 ? 0 : 0;
  const total = subtotal + shipping;

  const formatPrice = (price) => `₹${Number(price).toLocaleString("en-IN")}`;

  return (
    <main className="cart-page">
      {/* PAGE HEADING */}

      <section className="cart-heading">
        <motion.p
          className="cart-heading-eyebrow"
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
        >
          A LITTLE SOMETHING BEAUTIFUL
        </motion.p>


        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
        >
          Your Shopping Bag<span>.</span>
        </motion.h1>

        <motion.p
          className="cart-count"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2 }}
        >
          {itemCount} items in your bag
        </motion.p>

      </section>

      {/* EMPTY CART */}

      {cart.length === 0 ? (
        <motion.div
          className="empty-cart"
          initial={{ opacity: 0, y: 25 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <ShoppingBag size={48} strokeWidth={1} />

          <h2>Your bag is waiting for something lovely.</h2>

          <p>
            Discover little handmade treasures, thoughtfully crafted to bring a
            little more joy to everyday moments.
          </p>

          <Link to="/" className="cart-shop-btn">
            Explore Collection
            <ArrowRight size={17} />
          </Link>
        </motion.div>
      ) : (
        /* CART CONTENT */

        <div className="cart-layout">
          {/* LEFT: PRODUCTS */}

          <section className="cart-items">
            <div className="cart-list-heading">
              <span>PRODUCT DETAILS</span>
              <span>SUBTOTAL</span>
            </div>

            <AnimatePresence>
              {cart.map((item, index) => {
                const quantity = getQuantity(item);
                const unitPrice = getUnitPrice(item);
                const originalUnitPrice = getOriginalPrice(item);

                const itemKey =
                  item.cartItemId || `${item.id}-${item.color}-${index}`;

                return (
                  <motion.div
                    className="cart-item"
                    key={itemKey}
                    layout
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, x: -30 }}
                    transition={{ duration: 0.3 }}
                  >
                    <div className="cart-product">
                      <img src={item.image} alt={item.name} />

                      <div className="cart-product-info">
                        <span className="cart-category">
                          {item.category || "HANDMADE COLLECTION"}
                        </span>

                        <h3>{item.name}</h3>

                        <p className="cart-colour">
                          Colour: {item.color || "Original"}
                        </p>

                        <div className="cart-item-prices">
                          <strong>{formatPrice(unitPrice)}</strong>

                          {originalUnitPrice > unitPrice && (
                            <del>{formatPrice(originalUnitPrice)}</del>
                          )}
                        </div>

                        {Number(item.giftAddonPrice || 0) > 0 && (
                          <p className="cart-gift-price">
                            Includes {formatPrice(item.giftAddonPrice)} gift
                            extras
                          </p>
                        )}

                        {/* PERSONALISED GIFT DETAILS */}

                        {item.recipientName && (
                          <div className="cart-gift-details">
                            <h4>
                              <Gift size={15} />
                              Personalised Gift
                            </h4>

                            <p>
                              <strong>For:</strong>
                              {item.recipientName}
                            </p>

                            <p>
                              <strong>Occasion:</strong>
                              {item.giftOccasion}
                            </p>

                            {item.giftMessage && (
                              <p className="cart-gift-message">
                                <MessageCircle size={13} />"{item.giftMessage}"
                              </p>
                            )}

                            {item.greetingCard && (
                              <p>
                                <strong>Card:</strong>
                                {item.greetingCard}
                              </p>
                            )}

                            {item.wrapping && (
                              <p>
                                <strong>Wrapping:</strong>
                                {item.wrapping}
                              </p>
                            )}
                          </div>
                        )}

                        {/* QUANTITY */}

                        <div className="cart-quantity">
                          <button
                            onClick={() =>
                              decreaseQuantity(
                                item.cartItemId,
                                item.id,
                                item.color,
                              )
                            }
                            aria-label="Decrease quantity"
                          >
                            <Minus size={13} />
                          </button>

                          <AnimatePresence mode="wait" initial={false}>
                            <motion.span
                              key={quantity}
                              initial={{ opacity: 0, y: 5 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, y: -5 }}
                              transition={{ duration: 0.18 }}
                            >
                              {quantity}
                            </motion.span>
                          </AnimatePresence>

                          <button
                            onClick={() =>
                              increaseQuantity(
                                item.cartItemId,
                                item.id,
                                item.color,
                              )
                            }
                            aria-label="Increase quantity"
                          >
                            <Plus size={13} />
                          </button>
                        </div>

                        {/* REMOVE */}

                        <button
                          className="cart-remove"
                          onClick={() =>
                            removeItem(item.cartItemId, item.id, item.color)
                          }
                        >
                          <Trash2 size={13} />
                          Remove
                        </button>
                      </div>
                    </div>

                    <div className="cart-item-subtotal">
                      {formatPrice(unitPrice * quantity)}
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>

            <Link to="/" className="cart-continue">
              <ArrowLeft size={16} />
              Continue Shopping
            </Link>
          </section>

          {/* RIGHT: ORDER SUMMARY */}

          <motion.aside
            className="cart-summary"
            initial={{ opacity: 0, x: 25 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2 }}
          >
            <span className="summary-eyebrow">YOUR ORDER</span>

            <h2>Order Summary</h2>

            <div className="summary-row">
              <span>Subtotal</span>
              <span>{formatPrice(subtotal)}</span>
            </div>

            <div className="summary-row">
              <span>Delivery</span>
              <span className="free-delivery">FREE</span>
            </div>

            {savings > 0 && (
              <div className="summary-row savings-row">
                <span>Your Savings</span>
                <span>-{formatPrice(savings)}</span>
              </div>
            )}

            <div className="summary-divider"></div>

            <div className="summary-total">
              <span>Total</span>
              <AnimatePresence mode="wait" initial={false}>
                <motion.strong
                  key={total}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.2 }}
                >
                  {formatPrice(total)}
                </motion.strong>
              </AnimatePresence>
            </div>

            <p className="tax-note">Inclusive of applicable taxes</p>

            <button
              className="checkout-btn"
              onClick={() => navigate("/checkout")}
            >
              <span>Proceed to Checkout</span>
              <ArrowRight size={18} />
            </button>

            <div className="cart-note">
              <span>✦</span>
              Thoughtfully arranged, beautifully delivered.
            </div>
          </motion.aside>
        </div>
      )}
    </main>
  );
}

export default Cart;
