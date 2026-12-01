
import { useState } from "react";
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

import "../styles/ProductDetails.css";

/* =========================================
   PRODUCT CATALOG — MATCHES SHOP.JSX
========================================= */

const flowerImage =
  "https://images.unsplash.com/photo-1789406075648-fd2688a93865?auto=format&fit=crop&w=1000&q=90";

const plushieImage =
  "https://images.unsplash.com/photo-1753370241593-9cc8c17d7434?auto=format&fit=crop&w=1000&q=90";

const accessoryImage =
  "https://images.unsplash.com/photo-1752154969863-eaa74eaad97f?auto=format&fit=crop&w=1000&q=90";

const colorPalettes = {
  bouquets: [
    "Blush Pink", "Baby Pink", "Ivory", "Lavender",
    "Peach", "Red", "Pastel Yellow",
  ],
  bags: [
    "Cream", "Chocolate Brown", "Black", "Dusty Rose",
    "Sage Green", "Lavender", "Beige",
  ],
  plushies: [
    "Ivory", "Baby Pink", "Caramel", "White",
    "Grey", "Lavender",
  ],
  keychains: [
    "Caramel", "Chocolate Brown", "Cream",
    "White", "Baby Pink", "Honey Yellow",
  ],
  "home-decor": [
    "Ivory", "Blush Pink", "Sage Green",
    "Beige", "Lavender", "Chocolate Brown",
  ],
  accessories: [
    "Baby Pink", "Cream", "Black",
    "Lavender", "Peach", "Sage Green",
  ],
};

const descriptions = {
  bouquets:
    "A beautiful handmade crochet flower creation, carefully stitched with soft yarn. A forever keepsake made to bring warmth and happiness to every special moment.",
  bags:
    "A stylish handmade crochet accessory, designed for everyday adventures. Carefully crafted with durable yarn and a beautiful textured finish.",
  plushies:
    "Meet your new little companion! This adorable amigurumi creation is lovingly crocheted using soft yarn, making it a sweet gift for someone special.",
  keychains:
    "A tiny handmade keepsake, crafted stitch by stitch. Perfect for decorating your keys, handbag or gifting to someone you love.",
  "home-decor":
    "Bring a little handmade warmth into your home. Thoughtfully crocheted with beautiful yarn textures to make your favourite spaces feel extra special.",
  accessories:
    "A charming handmade accessory, carefully crocheted with soft yarn. A little detail that adds personality and handmade beauty to your everyday style.",
};

const rawProducts = [
  [1, "Blush Bloom Bouquet", "FLOWERS", "bouquets", 1499, 1799, flowerImage, "BESTSELLER"],
  [2, "Dahlia Crochet Tote", "BAGS", "bags", 1899, 2299, flowerImage, "POPULAR"],
  [3, "Little Bunny", "PLUSHIES", "plushies", 899, 1099, plushieImage, "NEW"],
  [4, "Teddy Bear Keychain", "KEYCHAINS", "keychains", 399, 499, accessoryImage, "FAVOURITE"],
  [5, "Pastel Tulip Bouquet", "FLOWERS", "bouquets", 1299, 1599, flowerImage, "NEW"],
  [6, "Sunflower Mini Bouquet", "FLOWERS", "bouquets", 999, 1199, flowerImage, "POPULAR"],
  [7, "Cherry Blossom Stem", "FLOWERS", "bouquets", 499, 599, flowerImage, "HANDMADE"],
  [8, "Everyday Crochet Sling", "BAGS", "bags", 1599, 1899, flowerImage, "BESTSELLER"],
  [9, "Cloud Nine Shoulder Bag", "BAGS", "bags", 2199, 2599, flowerImage, "NEW"],
  [10, "Mini Daisy Pouch", "BAGS", "bags", 799, 999, flowerImage, "FAVOURITE"],
  [11, "Sleepy Cat Plushie", "PLUSHIES", "plushies", 999, 1199, plushieImage, "POPULAR"],
  [12, "Mini Teddy Plushie", "PLUSHIES", "plushies", 699, 849, plushieImage, "HANDMADE"],
  [13, "Strawberry Bear", "PLUSHIES", "plushies", 1199, 1399, plushieImage, "NEW"],
  [14, "Daisy Flower Keychain", "KEYCHAINS", "keychains", 299, 399, accessoryImage, "FAVOURITE"],
  [15, "Mini Heart Keychain", "KEYCHAINS", "keychains", 249, 349, accessoryImage, "POPULAR"],
  [16, "Bow Charm Keychain", "KEYCHAINS", "keychains", 349, 449, accessoryImage, "NEW"],
  [17, "Crochet Daisy Coasters", "HOME DECOR", "home-decor", 599, 749, flowerImage, "HANDMADE"],
  [18, "Soft Yarn Cushion", "HOME DECOR", "home-decor", 1299, 1499, flowerImage, "POPULAR"],
  [19, "Crochet Scrunchie Set", "ACCESSORIES", "accessories", 399, 499, accessoryImage, "FAVOURITE"],
  [20, "Pastel Flower Hair Clip", "ACCESSORIES", "accessories", 299, 399, accessoryImage, "NEW"],
];

const products = rawProducts.map(
  ([id, name, category, collection, price, oldPrice, image, tag]) => ({
    id,
    name,
    category,
    collection,
    price,
    oldPrice,
    image,
    tag,
    description: descriptions[collection],
    yarnColors: colorPalettes[collection],
  })
);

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

  const product = products.find((item) => item.id === Number(id));

  if (!product) {
    return (
      <div className="product-not-found">
        <h2>Handmade creation not found</h2>
        <p>This little creation isn't available right now.</p>
        <Link to="/shop">Return to Shop</Link>
      </div>
    );
  }

  return <ProductDetailsContent key={id} product={product} />;
}

function ProductDetailsContent({ product }) {
  const [quantity, setQuantity] = useState(1);
  const [selectedColor, setSelectedColor] = useState(product.yarnColors[0]);
  const [added, setAdded] = useState(false);
  const [isGift, setIsGift] = useState(false);
  const [giftDetails, setGiftDetails] = useState(initialGiftDetails);

  const colors = product.yarnColors;

  const discount = Math.round(
    ((product.oldPrice - product.price) / product.oldPrice) * 100
  );

  const selectedCard = greetingCards.find(
    (card) => card.name === giftDetails.greetingCard
  );

  const selectedWrapping = wrappingOptions.find(
    (option) => option.name === giftDetails.wrapping
  );

  const giftAddonPrice = isGift
    ? (selectedCard?.price || 0) + (selectedWrapping?.price || 0)
    : 0;

  const formatPrice = (price) =>
    `₹${Number(price).toLocaleString("en-IN")}`;

  const updateGiftDetails = (e) => {
    const { name, value } = e.target;

    setGiftDetails((previous) => ({
      ...previous,
      [name]: value,
    }));

    setAdded(false);
  };

  const addToBag = () => {
    if (isGift && !giftDetails.recipientName.trim()) {
      alert("Please enter the recipient's name.");
      return;
    }

    const existingCart = JSON.parse(
      localStorage.getItem("TheCozyStitchCart") || "[]"
    );

    const newItem = {
      ...product,
      image: product.image,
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
        item.wrapping === newItem.wrapping
    );

    let updatedCart;

    if (existingIndex !== -1) {
      updatedCart = existingCart.map((item, index) =>
        index === existingIndex
          ? {
              ...item,
              quantity: Number(item.quantity || 1) + quantity,
            }
          : item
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
          <AnimatePresence mode="wait">
            <motion.img
              key={`${product.id}-${selectedColor}`}
              src={product.image}
              alt={`${product.name} - ${selectedColor}`}
              initial={{ opacity: 0, scale: 1.04 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.45 }}
            />
          </AnimatePresence>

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

          <p className="details-description">{product.description}</p>

          <div className="details-pricing">
            <span>{formatPrice(product.price)}</span>
            <del>{formatPrice(product.oldPrice)}</del>
            <small>{discount}% OFF</small>
          </div>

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
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              >
                <Minus size={15} />
              </button>

              <span>{quantity}</span>

              <button
                type="button"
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

          <button className="details-add-button" onClick={addToBag}>
            <ShoppingBag size={18} />
            {added ? "ADDED TO YOUR BAG ✓" : "ADD TO BAG"}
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
