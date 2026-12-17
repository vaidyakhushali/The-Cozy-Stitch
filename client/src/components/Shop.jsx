import { useEffect, useMemo, useState } from "react";

import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import {
  ArrowUpRight,
  ArrowUp,
  ShoppingBag,
  Heart,
  Search,
  SlidersHorizontal,
  X,
  Check,
} from "lucide-react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { loadProducts } from "../utils/loadProducts";
import {
  fetchWishlist,
  addWishlistItem,
  removeWishlistItem,
} from "../utils/wishlist";
import "../styles/Shop.css";
import "../styles/MobileShop.css";
import { API_BASE_URL } from "../config/api";

const collectionDetails = {
  bouquets: {
    title: "Crochet Bouquets",
    subtitle: "FLOWERS THAT LAST FOREVER",
    description:
      "Handcrafted yarn flowers that preserve beautiful memories, one stitch at a time.",
  },
  flowers: {
    title: "Crochet Bouquets",
    subtitle: "FLOWERS THAT LAST FOREVER",
    description:
      "Handcrafted yarn flowers that preserve beautiful memories, one stitch at a time.",
  },
  bags: {
    title: "Crochet Bags",
    subtitle: "CARRY A LITTLE HANDMADE LOVE",
    description:
      "Unique handmade bags designed to bring a little personality to your everyday style.",
  },
  plushies: {
    title: "Amigurumi Plushies",
    subtitle: "LITTLE FRIENDS, MADE WITH LOVE",
    description:
      "Adorable handmade companions, carefully crocheted with soft yarn and lots of love.",
  },
  amigurumi: {
    title: "Amigurumi Plushies",
    subtitle: "LITTLE FRIENDS, MADE WITH LOVE",
    description:
      "Adorable handmade companions, carefully crocheted with soft yarn and lots of love.",
  },
  keychains: {
    title: "Crochet Keychains",
    subtitle: "LITTLE THINGS, BIG HAPPINESS",
    description:
      "Tiny handmade keepsakes to add a touch of charm to your keys and bags.",
  },
  "home-decor": {
    title: "Crochet Home Décor",
    subtitle: "A LITTLE WARMTH FOR YOUR HOME",
    description:
      "Thoughtful handmade details to make your favourite spaces feel even cozier.",
  },
  accessories: {
    title: "Crochet Accessories",
    subtitle: "LITTLE DETAILS, LOTS OF CHARM",
    description:
      "Handcrafted everyday accessories with a little extra personality.",
  },
};

const categories = [
  "ALL",
  "FLOWERS",
  "BAGS",
  "PLUSHIES",
  "KEYCHAINS",
  "HOME DECOR",
  "ACCESSORIES",
];

const luxuryEase = [0.22, 1, 0.36, 1];

const headingContainerVariants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.12,
      delayChildren: 0.05,
    },
  },
};

const headingItemVariants = {
  hidden: { opacity: 0, y: 24 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.8,
      ease: luxuryEase,
    },
  },
};

const containerVariants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.07,
      delayChildren: 0.04,
    },
  },
};

const cardVariants = {
  hidden: {
    opacity: 0,
    y: 28,
    scale: 0.97,
  },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: {
      duration: 0.7,
      ease: luxuryEase,
    },
  },
  exit: {
    opacity: 0,
    scale: 0.95,
    y: 12,
    transition: {
      duration: 0.25,
      ease: "easeOut",
    },
  },
};
const getImageUrl = (image) => {
  if (!image) return "";

  if (
    image.startsWith("http://") ||
    image.startsWith("https://") ||
    image.startsWith("data:") ||
    image.startsWith("blob:")
  ) {
    return image;
  }

  if (image.startsWith("/uploads/")) {
    const backendUrl = API_BASE_URL.replace(/\/api\/?$/, "");
    return `${backendUrl}${image}`;
  }

  //*Preserve existing frontend public-folder images.
  return image;
};

function Shop() {
  const shouldReduceMotion = useReducedMotion();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const selectedCollection = searchParams.get("collection");

  const collectionKey =
    selectedCollection === "flowers"
      ? "bouquets"
      : selectedCollection === "amigurumi"
        ? "plushies"
        : selectedCollection;

  const collection =
    collectionDetails[selectedCollection] || collectionDetails[collectionKey];

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [cart, setCart] = useState(() =>
    JSON.parse(localStorage.getItem("TheCozyStitchCart") || "[]"),
  );

  const [wishlist, setWishlist] = useState([]);
  const [wishlistUpdating, setWishlistUpdating] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState("ALL");
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState("featured");
  const [priceFilter, setPriceFilter] = useState("all");
  const [mobilePanel, setMobilePanel] = useState(null);
  const [viewedProducts, setViewedProducts] = useState(0);

  //*FETCH PRODUCTS FROM MYSQL DATABASE
  useEffect(() => {
    const controller = new AbortController();

    const fetchProducts = async () => {
      try {
        setLoading(true);
        setLoadError("");
        setProducts(await loadProducts(controller.signal));
      } catch (error) {
        if (controller.signal.aborted) return;

        console.error("Shop product loading error:", error);
        setLoadError(
          "We couldn't load our handmade creations. Please try again.",
        );
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };

    fetchProducts();

    return () => controller.abort();
  }, []);

  //*FETCH LOGGED-IN CUSTOMER WISHLIST
  useEffect(() => {
    let active = true;

    const loadWishlist = async () => {
      const token = localStorage.getItem("token");

      if (!token) {
        setWishlist([]);
        return;
      }

      try {
        const items = await fetchWishlist();

        if (active) {
          setWishlist(
            Array.isArray(items) ? items.map((item) => Number(item.id)) : [],
          );
        }
      } catch (error) {
        if (active) {
          console.error("Wishlist loading error:", error.message);
        }
      }
    };

    loadWishlist();

    return () => {
      active = false;
    };
  }, []);

  //*KEEP CART COUNT IN SYNC
  useEffect(() => {
    const syncCart = () => {
      const savedCart = JSON.parse(
        localStorage.getItem("TheCozyStitchCart") || "[]",
      );

      setCart(savedCart);
    };

    window.addEventListener("TheCozyStitchCartUpdated", syncCart);

    return () => {
      window.removeEventListener("TheCozyStitchCartUpdated", syncCart);
    };
  }, []);

  const cartCount = cart.reduce(
    (total, item) => total + Number(item.quantity || 1),
    0,
  );

  //*FILTER AND SORT PRODUCTS
  const filteredProducts = useMemo(() => {
    let result = [...products];

    if (collectionKey) {
      result = result.filter((product) => product.collection === collectionKey);
    }

    if (selectedCategory !== "ALL") {
      result = result.filter(
        (product) => product.category === selectedCategory,
      );
    }

    if (search.trim()) {
      const term = search.toLowerCase();

      result = result.filter(
        (product) =>
          product.name.toLowerCase().includes(term) ||
          product.category.toLowerCase().includes(term) ||
          product.tag.toLowerCase().includes(term) ||
          product.description.toLowerCase().includes(term),
      );
    }

    if (priceFilter === "under500") {
      result = result.filter((product) => product.price < 500);
    } else if (priceFilter === "500to1000") {
      result = result.filter(
        (product) => product.price >= 500 && product.price <= 1000,
      );
    } else if (priceFilter === "1000to2000") {
      result = result.filter(
        (product) => product.price > 1000 && product.price <= 2000,
      );
    } else if (priceFilter === "above2000") {
      result = result.filter((product) => product.price > 2000);
    }

    if (sortBy === "price-low") {
      result.sort((a, b) => a.price - b.price);
    } else if (sortBy === "price-high") {
      result.sort((a, b) => b.price - a.price);
    } else if (sortBy === "newest") {
      result.sort(
        (a, b) =>
          new Date(b.created_at || 0) - new Date(a.created_at || 0) ||
          b.id - a.id,
      );
    } else if (sortBy === "popular") {
      const popularTags = ["BESTSELLER", "POPULAR", "FAVOURITE"];

      result.sort(
        (a, b) =>
          popularTags.indexOf(a.tag.toUpperCase()) -
          popularTags.indexOf(b.tag.toUpperCase()),
      );
    }

    return result;
  }, [products, collectionKey, selectedCategory, search, sortBy, priceFilter]);

  //*COUNT UNIQUE PRODUCTS THAT THE CUSTOMER HAS SCROLLED INTO VIEW
  useEffect(() => {
    const productCards = document.querySelectorAll(
      ".shop-section .product-grid .product-card",
    );

    if (!productCards.length) return;

    const viewed = new Set();

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            viewed.add(entry.target.dataset.productIndex);
          }
        });

        setViewedProducts(viewed.size);
      },
      {
        threshold: 0.35,
      },
    );

    productCards.forEach((card) => observer.observe(card));

    return () => observer.disconnect();
  }, [filteredProducts]);

  //*ADD TO CART
  const addToCart = (product) => {
    const existingCart = JSON.parse(
      localStorage.getItem("TheCozyStitchCart") || "[]",
    );

    const existingItem = existingCart.find(
      (item) => item.id === product.id && item.color === "Original",
    );

    let updatedCart;

    if (existingItem) {
      updatedCart = existingCart.map((item) =>
        item.id === product.id && item.color === "Original"
          ? {
              ...item,
              quantity: Number(item.quantity || 1) + 1,
            }
          : item,
      );
    } else {
      updatedCart = [
        ...existingCart,
        {
          ...product,
          color: "Original",
          quantity: 1,
        },
      ];
    }

    localStorage.setItem("TheCozyStitchCart", JSON.stringify(updatedCart));

    setCart(updatedCart);

    window.dispatchEvent(new Event("TheCozyStitchCartUpdated"));
  };

  //*ADD OR REMOVE PRODUCT FROM DATABASE WISHLIST
  const toggleWishlist = async (id) => {
    if (!localStorage.getItem("token")) {
      alert("Please login to save products to your wishlist.");
      navigate("/login");
      return;
    }

    if (wishlistUpdating.includes(id)) return;

    setWishlistUpdating((current) => [...current, id]);

    try {
      if (wishlist.includes(id)) {
        await removeWishlistItem(id);

        setWishlist((current) => current.filter((item) => item !== id));
      } else {
        await addWishlistItem(id);

        setWishlist((current) =>
          current.includes(id) ? current : [...current, id],
        );
      }
    } catch (error) {
      console.error("Wishlist update error:", error.message);
      alert(error.message || "Unable to update your wishlist.");
    } finally {
      setWishlistUpdating((current) => current.filter((item) => item !== id));
    }
  };

  const clearFilters = () => {
    setSelectedCategory("ALL");
    setSearch("");
    setSortBy("featured");
    setPriceFilter("all");
  };

  return (
    <section className="shop-section" id="shop">
      <motion.div
        className="shop-heading"
        variants={headingContainerVariants}
        initial={shouldReduceMotion ? "visible" : "hidden"}
        whileInView="visible"
        viewport={{ once: true, amount: 0.25 }}
      >
        <div className="shop-heading-left">
          <motion.p className="shop-eyebrow" variants={headingItemVariants}>
            ✦{" "}
            {collection
              ? collection.subtitle
              : "MADE WITH LOVE, STITCH BY STITCH"}{" "}
            ✦
          </motion.p>

          <motion.h2 variants={headingItemVariants}>
            {collection ? (
              <>
                Discover
                <br />
                <em>{collection.title}.</em>
              </>
            ) : (
              <>
                Little things,
                <br />
                <em>made with love.</em>
              </>
            )}
          </motion.h2>

          <motion.span
            className="shop-heading-accent-line"
            initial={shouldReduceMotion ? { scaleX: 1 } : { scaleX: 0 }}
            whileInView={{ scaleX: 1 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.9, delay: 0.25, ease: luxuryEase }}
          />
        </div>

        <motion.div
          className="shop-heading-right"
          variants={headingItemVariants}
        >
          <p>
            {collection
              ? collection.description
              : "Thoughtfully handcrafted crochet creations, made to bring warmth, joy and a little magic to everyday moments."}
          </p>

          <Link to={collection ? "/shop" : "/collections"} className="view-all">
            {collection ? "VIEW ALL PRODUCTS" : "VIEW ALL COLLECTIONS"}
            <ArrowUpRight size={17} />
          </Link>
        </motion.div>
      </motion.div>

      <div className="shop-topbar">
        <span>
          {collection
            ? collection.title.toUpperCase()
            : "OUR HANDMADE COLLECTION"}{" "}
          ({filteredProducts.length} PRODUCTS)
        </span>

        <Link to="/cart" className="cart-count">
          <ShoppingBag size={16} />
          BAG (
          <AnimatePresence mode="wait">
            <motion.span
              key={cartCount}
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
            >
              {cartCount}
            </motion.span>
          </AnimatePresence>
          )
        </Link>
      </div>

      {/* FILTERS */}
      <motion.div
        className="shop-filter-panel"
        initial={
          shouldReduceMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 24 }
        }
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.7, ease: luxuryEase }}
      >
        <div className="shop-search-box">
          <Search size={17} />

          <input
            type="text"
            placeholder="Search handmade creations..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          <AnimatePresence>
            {search && (
              <motion.button
                type="button"
                onClick={() => setSearch("")}
                aria-label="Clear search"
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
                whileTap={{ scale: 0.85 }}
                transition={{ duration: 0.2 }}
              >
                <X size={16} />
              </motion.button>
            )}
          </AnimatePresence>
        </div>

        {/* MOBILE FILTER ACTIONS */}
        <div className="mobile-shop-filter-actions">
          <button
            type="button"
            className={`mobile-shop-filter-button ${
              priceFilter !== "all" ? "has-active-filter" : ""
            }`}
            onClick={() => setMobilePanel("filter")}
            aria-label="Open price filters"
          >
            <SlidersHorizontal size={17} />
            <span>FILTER</span>
            {priceFilter !== "all" && <i />}
          </button>

          <button
            type="button"
            className="mobile-shop-filter-button"
            onClick={() => setMobilePanel("sort")}
            aria-label="Open sorting options"
          >
            <span>SORT</span>
            <ArrowUpRight size={16} />
          </button>
        </div>

        <div className="shop-filter-controls">
          <label className="shop-select-wrap">
            <SlidersHorizontal size={15} />

            <select
              value={priceFilter}
              onChange={(e) => setPriceFilter(e.target.value)}
              aria-label="Filter by price"
            >
              <option value="all">All Prices</option>
              <option value="under500">Under ₹500</option>
              <option value="500to1000">₹500 – ₹1,000</option>
              <option value="1000to2000">₹1,000 – ₹2,000</option>
              <option value="above2000">Above ₹2,000</option>
            </select>
          </label>

          <label className="shop-select-wrap">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              aria-label="Sort products"
            >
              <option value="featured">Featured</option>
              <option value="popular">Most Popular</option>
              <option value="newest">Newest</option>
              <option value="price-low">Price: Low to High</option>
              <option value="price-high">Price: High to Low</option>
            </select>
          </label>
        </div>

        <div className="shop-category-filters">
          {categories.map((category) => {
            const isActive = selectedCategory === category;
            return (
              <motion.button
                key={category}
                type="button"
                className={isActive ? "active" : ""}
                onClick={() => setSelectedCategory(category)}
                whileTap={shouldReduceMotion ? undefined : { scale: 0.96 }}
              >
                {isActive && (
                  <motion.span
                    layoutId="activeCategoryPill"
                    className="shop-category-active-bg"
                    transition={{
                      type: "spring",
                      stiffness: 380,
                      damping: 32,
                    }}
                  />
                )}
                <span className="shop-category-label">
                  {category === "ALL" ? "ALL CREATIONS" : category}
                </span>
              </motion.button>
            );
          })}
        </div>

        <AnimatePresence>
          {(search ||
            selectedCategory !== "ALL" ||
            priceFilter !== "all" ||
            sortBy !== "featured") && (
            <motion.button
              type="button"
              className="clear-shop-filters"
              onClick={clearFilters}
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              whileHover={shouldReduceMotion ? undefined : { x: 3 }}
              whileTap={shouldReduceMotion ? undefined : { scale: 0.95 }}
              transition={{ duration: 0.2 }}
            >
              CLEAR ALL FILTERS <X size={13} />
            </motion.button>
          )}
        </AnimatePresence>
      </motion.div>

      {/* MOBILE FILTER / SORT BOTTOM SHEET */}
      <AnimatePresence>
        {mobilePanel && (
          <motion.div
            className="mobile-shop-sheet-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setMobilePanel(null)}
          >
            <motion.div
              className="mobile-shop-sheet"
              role="dialog"
              aria-modal="true"
              aria-labelledby="mobile-shop-sheet-title"
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 30, stiffness: 300 }}
              onClick={(event) => event.stopPropagation()}
            >
              <div className="mobile-shop-sheet-handle" />
              <div className="mobile-shop-sheet-heading">
                <h3 id="mobile-shop-sheet-title">
                  {mobilePanel === "filter"
                    ? "Refine your search"
                    : "Sort creations"}
                </h3>
                <button
                  type="button"
                  onClick={() => setMobilePanel(null)}
                  aria-label="Close panel"
                >
                  <X size={19} />
                </button>
              </div>

              {mobilePanel === "filter" ? (
                <div className="mobile-shop-sheet-section">
                  <p>PRICE RANGE</p>
                  {[
                    ["all", "All prices"],
                    ["under500", "Under ₹500"],
                    ["500to1000", "₹500 – ₹1,000"],
                    ["1000to2000", "₹1,000 – ₹2,000"],
                    ["above2000", "Above ₹2,000"],
                  ].map(([value, label]) => (
                    <button
                      type="button"
                      key={value}
                      className={priceFilter === value ? "selected" : ""}
                      onClick={() => setPriceFilter(value)}
                    >
                      <span>{label}</span>
                      {priceFilter === value && <Check size={17} />}
                    </button>
                  ))}
                </div>
              ) : (
                <div className="mobile-shop-sheet-section">
                  <p>SORT BY</p>
                  {[
                    ["featured", "Featured"],
                    ["popular", "Most popular"],
                    ["newest", "Newest"],
                    ["price-low", "Price: low to high"],
                    ["price-high", "Price: high to low"],
                  ].map(([value, label]) => (
                    <button
                      type="button"
                      key={value}
                      className={sortBy === value ? "selected" : ""}
                      onClick={() => {
                        setSortBy(value);
                        setMobilePanel(null);
                      }}
                    >
                      <span>{label}</span>
                      {sortBy === value && <Check size={17} />}
                    </button>
                  ))}
                </div>
              )}

              <div className="mobile-shop-sheet-footer">
                <button
                  type="button"
                  className="mobile-shop-sheet-reset"
                  onClick={() => {
                    if (mobilePanel === "filter") setPriceFilter("all");
                    else setSortBy("featured");
                  }}
                >
                  RESET
                </button>
                <button
                  type="button"
                  className="mobile-shop-sheet-apply"
                  onClick={() => setMobilePanel(null)}
                >
                  SHOW {filteredProducts.length} CREATIONS
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* LOADING */}
      {loading && (
        <motion.div
          className="shop-empty"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
        >
          <h3>Gathering your little treasures...</h3>
          <p>Loading our handmade collection.</p>
        </motion.div>
      )}

      {/* ERROR */}
      {!loading && loadError && (
        <motion.div
          className="shop-empty"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <h3>Something went wrong.</h3>
          <p>{loadError}</p>
          <button
            className="shop-reset-button"
            onClick={() => window.location.reload()}
          >
            TRY AGAIN
          </button>
        </motion.div>
      )}

      {/* PRODUCT GRID */}
      {!loading &&
        !loadError &&
        (filteredProducts.length > 0 ? (
          <motion.div
            className="product-grid"
            variants={containerVariants}
            initial={shouldReduceMotion ? "visible" : "hidden"}
            whileInView="visible"
            viewport={{ once: true, amount: 0.05 }}
            key={`${selectedCollection}-${selectedCategory}-${search}-${sortBy}-${priceFilter}`}
          >
            <AnimatePresence mode="popLayout">
              {filteredProducts.map((product, index) => {
                const added = cart.some(
                  (item) =>
                    Number(item.id) === product.id && item.color === "Original",
                );

                const wished = wishlist.includes(product.id);

                const discount =
                  product.oldPrice > product.price && product.oldPrice > 0
                    ? Math.round(
                        ((product.oldPrice - product.price) /
                          product.oldPrice) *
                          100,
                      )
                    : 0;

                return (
                  <motion.article
                    className="product-card"
                    data-product-index={index}
                    key={product.id}
                    layout={!shouldReduceMotion}
                    variants={cardVariants}
                    exit="exit"
                    style={{ transformPerspective: 1000 }}
                    whileHover={
                      shouldReduceMotion
                        ? undefined
                        : {
                            y: -8,
                            rotateX: 1.5,
                            rotateY: -1.5,
                            transition: { duration: 0.35, ease: luxuryEase },
                          }
                    }
                  >
                    <span className="product-card-shine" aria-hidden="true" />

                    <div className="product-image-wrap">
                      <Link
                        to={`/product/${product.id}`}
                        className="product-image-link"
                      >
                        <motion.img
                          src={getImageUrl(product.image)}
                          alt={product.name}
                          className="product-image"
                          loading="lazy"
                          decoding="async"
                          initial={
                            shouldReduceMotion
                              ? { scale: 1, opacity: 1 }
                              : { scale: 1.08, opacity: 0.85 }
                          }
                          whileInView={{ scale: 1, opacity: 1 }}
                          viewport={{ once: true, amount: 0.15 }}
                          transition={{ duration: 0.9, ease: luxuryEase }}
                        />
                      </Link>

                      <div className="product-image-overlay" />

                      <span className="product-tag">{product.tag}</span>

                      {discount > 0 && (
                        <span className="product-discount">
                          {discount}% OFF
                        </span>
                      )}

                      <motion.button
                        type="button"
                        className={`product-wishlist ${
                          wished ? "is-wished" : ""
                        }`}
                        onClick={() => toggleWishlist(product.id)}
                        disabled={wishlistUpdating.includes(product.id)}
                        whileHover={
                          shouldReduceMotion ? undefined : { scale: 1.08 }
                        }
                        whileTap={
                          shouldReduceMotion ? undefined : { scale: 0.78 }
                        }
                        aria-label={
                          wished ? "Remove from wishlist" : "Add to wishlist"
                        }
                      >
                        <motion.span
                          key={wished ? "wished" : "unwished"}
                          initial={shouldReduceMotion ? false : { scale: 0.75 }}
                          animate={{
                            scale: wished ? [1, 1.35, 1] : 1,
                          }}
                          transition={{ duration: 0.35, ease: luxuryEase }}
                        >
                          <Heart
                            size={17}
                            fill={wished ? "currentColor" : "none"}
                          />
                        </motion.span>
                      </motion.button>

                      <motion.button
                        type="button"
                        className={`add-to-bag ${added ? "bag-added" : ""}`}
                        onClick={() => addToCart(product)}
                        disabled={product.stock <= 0}
                        whileTap={
                          shouldReduceMotion ? undefined : { scale: 0.96 }
                        }
                      >
                        <span>
                          {product.stock <= 0
                            ? "OUT OF STOCK"
                            : added
                              ? "ADDED TO BAG"
                              : "ADD TO BAG"}
                        </span>
                        <motion.span
                          className="add-to-bag-icon"
                          key={added ? "check" : "plus"}
                          initial={
                            shouldReduceMotion
                              ? false
                              : { scale: 0.6, opacity: 0 }
                          }
                          animate={{ scale: 1, opacity: 1 }}
                          transition={{ duration: 0.25, ease: luxuryEase }}
                        >
                          {added ? <Check size={15} /> : "+"}
                        </motion.span>
                      </motion.button>

                      <span className="product-index">
                        {String(index + 1).padStart(2, "0")} /{" "}
                        {String(filteredProducts.length).padStart(2, "0")}
                      </span>
                    </div>

                    <div className="product-info">
                      <div className="product-description">
                        <p>{product.category}</p>

                        <Link
                          to={`/product/${product.id}`}
                          className="product-name-link"
                        >
                          <h3>{product.name}</h3>
                        </Link>
                      </div>

                      <motion.div
                        className="product-price"
                        initial={
                          shouldReduceMotion
                            ? { opacity: 1, y: 0 }
                            : { opacity: 0, y: 8 }
                        }
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        transition={{
                          duration: 0.5,
                          delay: 0.12,
                          ease: luxuryEase,
                        }}
                      >
                        <span>₹{product.price.toLocaleString("en-IN")}</span>

                        {product.oldPrice > product.price && (
                          <del>₹{product.oldPrice.toLocaleString("en-IN")}</del>
                        )}
                      </motion.div>
                    </div>

                    <div className="product-card-line" />
                  </motion.article>
                );
              })}
            </AnimatePresence>
          </motion.div>
        ) : (
          <motion.div
            className="shop-empty"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <h3>No creations found.</h3>
            <p>
              Try another search or adjust your filters to discover something
              lovely.
            </p>

            <button className="shop-reset-button" onClick={clearFilters}>
              CLEAR FILTERS
            </button>
          </motion.div>
        ))}

      <motion.div
        className="shop-footer"
        initial={{ opacity: 0, y: 25 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.8 }}
      >
        <p>HANDMADE WITH LOVE. STITCHED TO LAST.</p>

        <a href="#shop">
          BACK TO TOP <ArrowUpRight size={15} />
        </a>

        <span>THE COZY STITCH © 2026</span>
      </motion.div>

      {/* MOBILE PRODUCT SCROLL PROGRESS + BACK TO TOP */}
      {!loading && !loadError && filteredProducts.length > 0 && (
        <div className="mobile-shop-progress">
          <div className="mobile-shop-progress-copy">
            <span>{Math.min(viewedProducts, filteredProducts.length)}</span>
            <span className="mobile-shop-progress-divider">/</span>
            <span>{filteredProducts.length} </span>
          </div>

          <div
            className="mobile-shop-progress-track"
            role="progressbar"
            aria-label="Products viewed"
            aria-valuemin={0}
            aria-valuemax={filteredProducts.length}
            aria-valuenow={Math.min(viewedProducts, filteredProducts.length)}
          >
            <span
              style={{
                width: `${
                  (Math.min(viewedProducts, filteredProducts.length) /
                    filteredProducts.length) *
                  100
                }%`,
              }}
            />
          </div>

          <button
            type="button"
            className="mobile-shop-top-button"
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            aria-label="Scroll to top"
          >
            <ArrowUp size={17} />
          </button>
        </div>
      )}
    </section>
  );
}

export default Shop;
