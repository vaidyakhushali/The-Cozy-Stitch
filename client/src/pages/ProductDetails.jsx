import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft,
  ShoppingBag,
  Plus,
  Minus,
  Heart,
  Gift,
  Sparkles,
  MessageCircle,
} from "lucide-react";

import { API_BASE_URL } from "../config/api";
import { normalizeProduct } from "../utils/products";
import "../styles/ProductDetails.css";

// COLOUR-SPECIFIC BOUQUET IMAGES
const bouquetColorImages = {
  "Blush Pink": "/images/bouquet-blush-pink.png",
  "Baby Pink": "/images/bouquet-baby-pink.png",
  Lavender: "/images/bouquet-lavender.png",
  Peach: "/images/bouquet-peach.png",
  Red: "/images/bouquet-red.png",
  "Pastel Yellow": "/images/bouquet-pastel-yellow.png",
};

const dahliaToteColorImages = {
  Cream: "/images/dahlia-crochet-tote-cream.png",
  "Chocolate Brown": "/images/dahlia-crochet-tote-chocolate-brown.png",
  Black: "/images/dahlia-crochet-tote-black.png",
  "Dusty Rose": "/images/dahlia-crochet-tote-dusty-rose.png",
  "Sage Green": "/images/dahlia-crochet-tote-sage-green.png",
  Lavender: "/images/dahlia-crochet-tote-lavender.png",
  Beige: "/images/dahlia-crochet-tote-beige.png",
};
const colorPalettes = {
  bouquets: [
    "Blush Pink",
    "Baby Pink",
    "Ivory",
    "Lavender",
    "Peach",
    "Red",
    "Pastel Yellow",
  ],
  bags: [
    "Cream",
    "Chocolate Brown",
    "Black",
    "Dusty Rose",
    "Sage Green",
    "Lavender",
    "Beige",
  ],
  plushies: ["Ivory", "Baby Pink", "Caramel", "White", "Grey", "Lavender"],
  keychains: [
    "Caramel",
    "Chocolate Brown",
    "Cream",
    "White",
    "Baby Pink",
    "Honey Yellow",
  ],
  "home-decor": [
    "Ivory",
    "Blush Pink",
    "Sage Green",
    "Beige",
    "Lavender",
    "Chocolate Brown",
  ],
  accessories: [
    "Baby Pink",
    "Cream",
    "Black",
    "Lavender",
    "Peach",
    "Sage Green",
  ],
};

const descriptions = {
  bouquets:
    "A beautiful handmade crochet flower creation, carefully stitched with soft yarn. A forever keepsake made to bring warmth and happiness to every special moment.",
  bags: "A stylish handmade crochet accessory, designed for everyday adventures. Carefully crafted with durable yarn and a beautiful textured finish.",
  plushies:
    "Meet your new little companion! This adorable amigurumi creation is lovingly crocheted using soft yarn, making it a sweet gift for someone special.",
  keychains:
    "A tiny handmade keepsake, crafted stitch by stitch. Perfect for decorating your keys, handbag or gifting to someone you love.",
  "home-decor":
    "Bring a little handmade warmth into your home. Thoughtfully crocheted with beautiful yarn textures to make your favourite spaces feel extra special.",
  accessories:
    "A charming handmade accessory, carefully crocheted with soft yarn. A little detail that adds personality and handmade beauty to your everyday style.",
};

const occasions = [
  "Birthday",
  "Anniversary",
  "Love & Romance",
  "Valentine's Day",
  "Congratulations",
  "Thank You",
  "Get Well Soon",
  "Just Because",
];

const greetingCards = [
  { name: "No Greeting Card", price: 0 },
  { name: "Handmade With Love Card", price: 99 },
  { name: "Elegant Luxury Card", price: 149 },
  { name: "Personalised Message Card", price: 149 },
];

const wrappingOptions = [
  { name: "No Gift Wrapping", price: 0 },
  { name: "Signature Gift Wrapping", price: 149 },
  { name: "Luxury Premium Wrapping", price: 249 },
];

const initialGiftDetails = {
  recipientName: "",
  giftOccasion: "Birthday",
  giftMessage: "",
  greetingCard: "No Greeting Card",
  wrapping: "No Gift Wrapping",
};

function ProductDetails() {
  const { id } = useParams();
  const [product, setProduct] = useState(null);
  const [loadState, setLoadState] = useState("loading");
  const [errorMessage, setErrorMessage] = useState("");
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    const fetchProduct = async () => {
      setLoadState("loading");
      setErrorMessage("");

      try {
        const response = await fetch(
          `${API_BASE_URL}/products/${encodeURIComponent(id)}`,
          { signal: controller.signal },
        );

        const data = await response.json();

        if (!response.ok) {
          const error = new Error(data.message || "Unable to load product.");
          error.status = response.status;
          throw error;
        }

        setProduct(normalizeProduct(data));
        setLoadState("success");
      } catch (error) {
        if (error.name === "AbortError") return;

        setErrorMessage(
          error.message || "Unable to load this handmade creation.",
        );

        setLoadState(error.status === 404 ? "notFound" : "error");
      }
    };

    fetchProduct();

    return () => controller.abort();
  }, [id, retryCount]);

  if (loadState === "loading") {
    return (
      <main
        className="product-details-feedback"
        role="status"
        aria-live="polite"
      >
        <ShoppingBag size={36} strokeWidth={1} />
        <h1>Finding your handmade creation...</h1>
      </main>
    );
  }

  if (loadState === "notFound") {
    return (
      <main className="product-details-feedback">
        <h2>Handmade creation not found</h2>
        <p>{errorMessage}</p>
        <Link to="/shop">Return to Shop</Link>
      </main>
    );
  }

  if (loadState === "error") {
    return (
      <main className="product-details-feedback" role="alert">
        <h2>We couldn't load this creation.</h2>
        <p>{errorMessage}</p>

        <button
          type="button"
          onClick={() => setRetryCount((count) => count + 1)}
        >
          Try again
        </button>

        <Link to="/shop">Return to Shop</Link>
      </main>
    );
  }

  return <ProductDetailsContent key={id} product={product} />;
}

function ProductDetailsContent({ product }) {
  const colors = colorPalettes[product.collection] || ["Original"];

  const [quantity, setQuantity] = useState(1);
  const [selectedColor, setSelectedColor] = useState(colors[0]);
  const [added, setAdded] = useState(false);
  const [isGift, setIsGift] = useState(false);
  const [giftDetails, setGiftDetails] = useState(initialGiftDetails);

  const stock = Number(product.stock || 0);

  // USE THE SELECTED COLOUR'S IMAGE FOR BOUQUETS
  // Other product categories continue using their original image.
  const selectedImage =
    product.collection === "bouquets"
      ? bouquetColorImages[selectedColor] || product.image
      : product.collection === "bags" &&
          product.name.toLowerCase().includes("dahlia")
        ? dahliaToteColorImages[selectedColor] || product.image
      : product.image;

  const discount =
    product.oldPrice > product.price && product.oldPrice > 0
      ? Math.round(
          ((product.oldPrice - product.price) / product.oldPrice) * 100,
        )
      : 0;

  const selectedCard = greetingCards.find(
    (card) => card.name === giftDetails.greetingCard,
  );

  const selectedWrapping = wrappingOptions.find(
    (option) => option.name === giftDetails.wrapping,
  );

  const giftAddonPrice = isGift
    ? (selectedCard?.price || 0) + (selectedWrapping?.price || 0)
    : 0;

  const formatPrice = (price) => `₹${Number(price).toLocaleString("en-IN")}`;

  const updateGiftDetails = (e) => {
    const { name, value } = e.target;

    setGiftDetails((previous) => ({
      ...previous,
      [name]: value,
    }));

    setAdded(false);
  };

  const addToBag = () => {
    if (stock <= 0 || quantity > stock) {
      return;
    }

    if (isGift && !giftDetails.recipientName.trim()) {
      alert("Please enter the recipient's name.");
      return;
    }

    const existingCart = JSON.parse(
      localStorage.getItem("TheCozyStitchCart") || "[]",
    );

    const newItem = {
      ...product,

      // SAVE THE SELECTED COLOUR IMAGE IN THE CART
      image: selectedImage,

      quantity,
      color: selectedColor,

      recipientName: isGift ? giftDetails.recipientName.trim() : "",

      giftOccasion: isGift ? giftDetails.giftOccasion : "",
      giftMessage: isGift ? giftDetails.giftMessage.trim() : "",
      greetingCard: isGift ? giftDetails.greetingCard : "",
      wrapping: isGift ? giftDetails.wrapping : "",
      giftAddonPrice,
    };

    const existingIndex = existingCart.findIndex(
      (item) =>
        item.id === newItem.id &&
        item.color === newItem.color &&
        item.recipientName === newItem.recipientName &&
        item.giftOccasion === newItem.giftOccasion &&
        item.giftMessage === newItem.giftMessage &&
        item.greetingCard === newItem.greetingCard &&
        item.wrapping === newItem.wrapping,
    );

    const existingQuantity =
      existingIndex === -1
        ? 0
        : Number(existingCart[existingIndex].quantity || 1);

    if (existingQuantity + quantity > stock) {
      alert(`Only ${stock} units of this creation are available.`);
      return;
    }

    let updatedCart;

    if (existingIndex !== -1) {
      updatedCart = existingCart.map((item, index) =>
        index === existingIndex
          ? {
              ...item,
              quantity: Number(item.quantity || 1) + quantity,
            }
          : item,
      );
    } else {
      let cartItemNumber = existingCart.length + 1;
      let cartItemId = `cart-${newItem.id}-${cartItemNumber}`;

      while (existingCart.some((item) => item.cartItemId === cartItemId)) {
        cartItemNumber += 1;
        cartItemId = `cart-${newItem.id}-${cartItemNumber}`;
      }

      newItem.cartItemId = cartItemId;
      updatedCart = [...existingCart, newItem];
    }

    localStorage.setItem("TheCozyStitchCart", JSON.stringify(updatedCart));

    setAdded(true);

    window.dispatchEvent(new Event("TheCozyStitchCartUpdated"));
  };

  return (
    <main className="product-details-page">
      <div className="details-back">
        <Link to="/shop">
          <ArrowLeft size={17} />
          BACK TO SHOP
        </Link>
      </div>

      <div className="details-container">
        <motion.div
          className="details-image"
          initial={{ opacity: 0, x: -35 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.8 }}
        >
          {selectedImage ? (
            <AnimatePresence mode="wait">
              <motion.img
                key={`${product.id}-${selectedColor}`}
                src={selectedImage}
                alt={`${product.name} - ${selectedColor}`}
                initial={{ opacity: 0, scale: 1.04 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.45 }}
              />
            </AnimatePresence>
          ) : (
            <div
              className="details-image-placeholder"
              role="img"
              aria-label={`${product.name} image unavailable`}
            >
              <ShoppingBag size={36} strokeWidth={1} />
              <span>Image unavailable</span>
            </div>
          )}

          <span className="details-tag">{product.tag}</span>

          <span className="selected-image-color">{selectedColor}</span>
        </motion.div>

        <motion.div
          className="details-info"
          initial={{ opacity: 0, x: 35 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.8, delay: 0.15 }}
        >
          <p className="details-category">{product.category}</p>

          <h1>{product.name}</h1>

          <p className="details-description">
            {product.description || descriptions[product.collection] || ""}
          </p>

          <div className="details-pricing">
            <span>{formatPrice(product.price)}</span>

            {discount > 0 && (
              <>
                <del>{formatPrice(product.oldPrice)}</del>
                <small>{discount}% OFF</small>
              </>
            )}
          </div>

          <p
            className={`details-stock ${
              stock > 0 ? "in-stock" : "out-of-stock"
            }`}
          >
            {stock > 0 ? `${stock} available` : "Currently out of stock"}
          </p>

          <div className="details-divider"></div>

          {/* YARN COLOUR SELECTION */}

          <div className="color-selection">
            <p>CHOOSE YOUR YARN COLOUR</p>

            <div className="color-options">
              {colors.map((color) => (
                <button
                  key={color}
                  type="button"
                  className={
                    selectedColor === color
                      ? "color-option active"
                      : "color-option"
                  }
                  aria-pressed={selectedColor === color}
                  onClick={() => {
                    setSelectedColor(color);
                    setAdded(false);
                  }}
                >
                  {color}
                </button>
              ))}
            </div>
          </div>

          {/* QUANTITY */}

          <div className="quantity-selection">
            <p>QUANTITY</p>

            <div className="quantity-control">
              <button
                type="button"
                aria-label="Decrease quantity"
                disabled={quantity <= 1}
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              >
                <Minus size={15} />
              </button>

              <span>{quantity}</span>

              <button
                type="button"
                aria-label="Increase quantity"
                disabled={quantity >= stock}
                onClick={() => setQuantity((q) => q + 1)}
              >
                <Plus size={15} />
              </button>
            </div>
          </div>

          <div className="details-divider"></div>

          {/* PERSONALISED GIFTING */}

          <section className="personalised-gift">
            <div className="gift-section-heading">
              <div className="gift-heading-icon">
                <Gift size={21} />
              </div>

              <div>
                <p className="gift-eyebrow">MAKE IT EXTRA SPECIAL</p>
                <h2>Personalised Gifting</h2>
              </div>
            </div>

            <p className="gift-intro">
              Make your handmade creation even more meaningful with a
              personalised message, greeting card and beautiful wrapping.
            </p>

            <label className="gift-toggle">
              <input
                type="checkbox"
                checked={isGift}
                onChange={(e) => {
                  setIsGift(e.target.checked);
                  setAdded(false);
                }}
              />

              <span className="gift-toggle-track"></span>

              <span>
                <strong>Make this a gift</strong>
                <small>Add a personal message, card and wrapping</small>
              </span>
            </label>

            <AnimatePresence>
              {isGift && (
                <motion.div
                  className="gift-customisation"
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.4 }}
                >
                  <div className="gift-field">
                    <label>RECIPIENT'S NAME *</label>

                    <input
                      type="text"
                      name="recipientName"
                      placeholder="Who is this handmade gift for?"
                      value={giftDetails.recipientName}
                      onChange={updateGiftDetails}
                      maxLength={100}
                    />
                  </div>

                  <div className="gift-field">
                    <label>WHAT ARE WE CELEBRATING?</label>

                    <select
                      name="giftOccasion"
                      value={giftDetails.giftOccasion}
                      onChange={updateGiftDetails}
                    >
                      {occasions.map((occasion) => (
                        <option key={occasion} value={occasion}>
                          {occasion}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="gift-field">
                    <label>
                      <MessageCircle size={14} />
                      YOUR PERSONAL MESSAGE
                    </label>

                    <textarea
                      name="giftMessage"
                      placeholder="Write something from the heart..."
                      value={giftDetails.giftMessage}
                      onChange={updateGiftDetails}
                      maxLength={250}
                      rows={4}
                    />

                    <small className="gift-character-count">
                      {giftDetails.giftMessage.length}/250 characters
                    </small>
                  </div>

                  <div className="gift-field">
                    <label>CHOOSE A GREETING CARD</label>

                    <div className="gift-choice-list">
                      {greetingCards.map((card) => (
                        <label className="gift-choice" key={card.name}>
                          <input
                            type="radio"
                            name="greetingCard"
                            value={card.name}
                            checked={giftDetails.greetingCard === card.name}
                            onChange={updateGiftDetails}
                          />

                          <span>{card.name}</span>

                          <strong>
                            {card.price === 0
                              ? "FREE"
                              : `+ ${formatPrice(card.price)}`}
                          </strong>
                        </label>
                      ))}
                    </div>
                  </div>

                  <div className="gift-field">
                    <label>GIFT WRAPPING</label>

                    <div className="gift-choice-list">
                      {wrappingOptions.map((option) => (
                        <label className="gift-choice" key={option.name}>
                          <input
                            type="radio"
                            name="wrapping"
                            value={option.name}
                            checked={giftDetails.wrapping === option.name}
                            onChange={updateGiftDetails}
                          />

                          <span>{option.name}</span>

                          <strong>
                            {option.price === 0
                              ? "FREE"
                              : `+ ${formatPrice(option.price)}`}
                          </strong>
                        </label>
                      ))}
                    </div>
                  </div>

                  <div className="gift-price-preview">
                    <div>
                      <Sparkles size={17} />
                      <span>Gift customisation</span>
                    </div>

                    <strong>{formatPrice(giftAddonPrice)}</strong>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </section>

          {/* ADD TO BAG */}

          <button
            className="details-add-button"
            onClick={addToBag}
            disabled={stock <= 0}
          >
            <ShoppingBag size={18} />

            {stock <= 0
              ? "OUT OF STOCK"
              : added
                ? "ADDED TO YOUR BAG ✓"
                : "ADD TO BAG"}
          </button>

          <p className="details-note">
            ✦ HANDMADE WITH LOVE · STITCHED TO LAST
          </p>

          <div className="details-divider"></div>

          <div className="details-extra">
            <p>
              <Heart size={16} />
              Made for meaningful moments
            </p>

            <p>✦ Carefully handcrafted, stitch by stitch</p>
            <p>✦ Thoughtfully packed and delivered with love</p>
          </div>
        </motion.div>
      </div>
    </main>
  );
}

export default ProductDetails;
