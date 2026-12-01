
import { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowUpRight,
  ShoppingBag,
  Heart,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import "../styles/Shop.css";

const API_URL = "http://localhost:5000/api";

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

const containerVariants = {
  hidden: {},
  visible: {
    transition: { staggerChildren: 0.08 },
  },
};

const cardVariants = {
  hidden: {
    opacity: 0,
    y: 35,
    clipPath: "inset(12% 0 0 0)",
  },
  visible: {
    opacity: 1,
    y: 0,
    clipPath: "inset(0% 0 0 0)",
    transition: {
      duration: 0.75,
      ease: [0.22, 1, 0.36, 1],
    },
  },
};

const normalizeCategory = (category = "") => {
  const value = category.toUpperCase().trim();

  if (value.includes("FLOWER") || value.includes("BOUQUET")) {
    return "FLOWERS";
  }

  if (value.includes("BAG")) return "BAGS";

  if (
    value.includes("PLUSH") ||
    value.includes("AMIGURUMI")
  ) {
    return "PLUSHIES";
  }

  if (value.includes("KEYCHAIN")) return "KEYCHAINS";

  if (
    value.includes("HOME DECOR") ||
    value.includes("HOME DÉCOR")
  ) {
    return "HOME DECOR";
  }

  if (value.includes("ACCESSOR")) return "ACCESSORIES";

  return value;
};

const getCollection = (category) => {
  const normalized = normalizeCategory(category);

  const collectionMap = {
    FLOWERS: "bouquets",
    BAGS: "bags",
    PLUSHIES: "plushies",
    KEYCHAINS: "keychains",
    "HOME DECOR": "home-decor",
    ACCESSORIES: "accessories",
  };

  return collectionMap[normalized] || "other";
};

const normalizeProduct = (product) => {
  const category = normalizeCategory(product.category);

  return {
    ...product,
    id: Number(product.id),
    name: product.name || "Handmade Creation",
    category,
    collection: getCollection(category),
    price: Number(product.price || 0),
    oldPrice: Number(product.old_price ?? product.oldPrice ?? product.price ?? 0),
    image:
      product.image ||
      product.image_url ||
      product.product_image ||
      "",
    tag: product.tag || "HANDMADE",
    description: product.description || "",
    stock: Number(product.stock || 0),
  };
};

function Shop() {
  const [searchParams] = useSearchParams();

  const selectedCollection = searchParams.get("collection");

  const collectionKey =
    selectedCollection === "flowers"
      ? "bouquets"
      : selectedCollection === "amigurumi"
        ? "plushies"
        : selectedCollection;

  const collection = collectionDetails[selectedCollection] ||
    collectionDetails[collectionKey];

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [cart, setCart] = useState(() =>
    JSON.parse(localStorage.getItem("TheCozyStitchCart") || "[]")
  );

  const [wishlist, setWishlist] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState("ALL");
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState("featured");
  const [priceFilter, setPriceFilter] = useState("all");

  // FETCH PRODUCTS FROM MYSQL DATABASE
  useEffect(() => {
    const fetchProducts = async () => {
      try {
        setLoading(true);
        setLoadError("");

        const response = await fetch(`${API_URL}/products`);

        if (!response.ok) {
          throw new Error("Unable to load products.");
        }

        const data = await response.json();

        const productList = Array.isArray(data)
          ? data
          : Array.isArray(data.products)
            ? data.products
            : [];

        setProducts(productList.map(normalizeProduct));
      } catch (error) {
        console.error("Shop product loading error:", error);
        setLoadError(
          "We couldn't load our handmade creations. Please try again."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchProducts();
  }, []);

  // KEEP CART COUNT IN SYNC
  useEffect(() => {
    const syncCart = () => {
      const savedCart = JSON.parse(
        localStorage.getItem("TheCozyStitchCart") || "[]"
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
    0
  );

  // FILTER AND SORT PRODUCTS
  const filteredProducts = useMemo(() => {
    let result = [...products];

    if (collectionKey) {
      result = result.filter(
        (product) => product.collection === collectionKey
      );
    }

    if (selectedCategory !== "ALL") {
      result = result.filter(
        (product) => product.category === selectedCategory
      );
    }

    if (search.trim()) {
      const term = search.toLowerCase();

      result = result.filter(
        (product) =>
          product.name.toLowerCase().includes(term) ||
          product.category.toLowerCase().includes(term) ||
          product.tag.toLowerCase().includes(term) ||
          product.description.toLowerCase().includes(term)
      );
    }

    if (priceFilter === "under500") {
      result = result.filter((product) => product.price < 500);
    } else if (priceFilter === "500to1000") {
      result = result.filter(
        (product) => product.price >= 500 && product.price <= 1000
      );
    } else if (priceFilter === "1000to2000") {
      result = result.filter(
        (product) => product.price > 1000 && product.price <= 2000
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
          b.id - a.id
      );
    } else if (sortBy === "popular") {
      const popularTags = ["BESTSELLER", "POPULAR", "FAVOURITE"];

      result.sort(
        (a, b) =>
          popularTags.indexOf(a.tag.toUpperCase()) -
          popularTags.indexOf(b.tag.toUpperCase())
      );
    }

    return result;
  }, [
    products,
    collectionKey,
    selectedCategory,
    search,
    sortBy,
    priceFilter,
  ]);

  // ADD TO CART
  const addToCart = (product) => {
    const existingCart = JSON.parse(
      localStorage.getItem("TheCozyStitchCart") || "[]"
    );

    const existingItem = existingCart.find(
      (item) => item.id === product.id && item.color === "Original"
    );

    let updatedCart;

    if (existingItem) {
      updatedCart = existingCart.map((item) =>
        item.id === product.id && item.color === "Original"
          ? {
              ...item,
              quantity: Number(item.quantity || 1) + 1,
            }
          : item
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

    localStorage.setItem(
      "TheCozyStitchCart",
      JSON.stringify(updatedCart)
    );

    setCart(updatedCart);

    window.dispatchEvent(
      new Event("TheCozyStitchCartUpdated")
    );
  };

  const toggleWishlist = (id) => {
    setWishlist((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id]
    );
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
        initial={{ opacity: 0, y: 35 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.25 }}
        transition={{ duration: 0.9 }}
      >
        <div className="shop-heading-left">
          <p className="shop-eyebrow">
            ✦{" "}
            {collection
              ? collection.subtitle
              : "MADE WITH LOVE, STITCH BY STITCH"}{" "}
            ✦
          </p>

          <h2>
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
          </h2>
        </div>

        <div className="shop-heading-right">
          <p>
            {collection
              ? collection.description
              : "Thoughtfully handcrafted crochet creations, made to bring warmth, joy and a little magic to everyday moments."}
          </p>

          <Link
            to={collection ? "/shop" : "/collections"}
            className="view-all"
          >
            {collection ? "VIEW ALL PRODUCTS" : "VIEW ALL COLLECTIONS"}
            <ArrowUpRight size={17} />
          </Link>
        </div>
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
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
      >
        <div className="shop-search-box">
          <Search size={17} />

          <input
            type="text"
            placeholder="Search handmade creations..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          {search && (
            <button
              onClick={() => setSearch("")}
              aria-label="Clear search"
            >
              <X size={16} />
            </button>
          )}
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
          {categories.map((category) => (
            <button
              key={category}
              className={
                selectedCategory === category ? "active" : ""
              }
              onClick={() => setSelectedCategory(category)}
            >
              {category === "ALL" ? "ALL CREATIONS" : category}
            </button>
          ))}
        </div>

        {(search ||
          selectedCategory !== "ALL" ||
          priceFilter !== "all" ||
          sortBy !== "featured") && (
          <button
            className="clear-shop-filters"
            onClick={clearFilters}
          >
            CLEAR ALL FILTERS <X size={13} />
          </button>
        )}
      </motion.div>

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
            initial="hidden"
            animate="visible"
            key={`${selectedCollection}-${selectedCategory}-${search}-${sortBy}-${priceFilter}`}
          >
            {filteredProducts.map((product, index) => {
              const added = cart.some(
                (item) =>
                  Number(item.id) === product.id &&
                  item.color === "Original"
              );

              const wished = wishlist.includes(product.id);

              const discount =
                product.oldPrice > product.price && product.oldPrice > 0
                  ? Math.round(
                      ((product.oldPrice - product.price) /
                        product.oldPrice) *
                        100
                    )
                  : 0;

              return (
                <motion.article
                  className="product-card"
                  key={product.id}
                  variants={cardVariants}
                  whileHover={{ y: -7 }}
                  transition={{ duration: 0.35 }}
                >
                  <div className="product-image-wrap">
                    <Link
                      to={`/product/${product.id}`}
                      className="product-image-link"
                    >
                      <motion.img
                        src={product.image}
                        alt={product.name}
                        className="product-image"
                        initial={{ scale: 1.08 }}
                        animate={{ scale: 1 }}
                        whileHover={{ scale: 1.07 }}
                        transition={{ duration: 1.1 }}
                      />
                    </Link>

                    <div className="product-image-overlay" />

                    <span className="product-tag">
                      {product.tag}
                    </span>

                    {discount > 0 && (
                      <span className="product-discount">
                        {discount}% OFF
                      </span>
                    )}

                    <motion.button
                      className={`product-wishlist ${
                        wished ? "is-wished" : ""
                      }`}
                      onClick={() => toggleWishlist(product.id)}
                      whileTap={{ scale: 0.75 }}
                      aria-label={
                        wished
                          ? "Remove from wishlist"
                          : "Add to wishlist"
                      }
                    >
                      <motion.span
                        animate={{
                          scale: wished ? [1, 1.35, 1] : 1,
                        }}
                        transition={{ duration: 0.3 }}
                      >
                        <Heart
                          size={17}
                          fill={wished ? "currentColor" : "none"}
                        />
                      </motion.span>
                    </motion.button>

                    <motion.button
                      className={`add-to-bag ${
                        added ? "bag-added" : ""
                      }`}
                      onClick={() => addToCart(product)}
                      disabled={product.stock <= 0}
                      whileTap={{ scale: 0.96 }}
                    >
                      <span>
                        {product.stock <= 0
                          ? "OUT OF STOCK"
                          : added
                            ? "ADDED TO BAG"
                            : "ADD TO BAG"}
                      </span>
                      <span>{added ? "✓" : "+"}</span>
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

                    <div className="product-price">
                      <span>
                        ₹{product.price.toLocaleString("en-IN")}
                      </span>

                      {product.oldPrice > product.price && (
                        <del>
                          ₹{product.oldPrice.toLocaleString("en-IN")}
                        </del>
                      )}
                    </div>
                  </div>

                  <div className="product-card-line" />
                </motion.article>
              );
            })}
          </motion.div>
        ) : (
          <motion.div
            className="shop-empty"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <h3>No creations found.</h3>
            <p>
              Try another search or adjust your filters to discover
              something lovely.
            </p>

            <button
              className="shop-reset-button"
              onClick={clearFilters}
            >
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
    </section>
  );
}

export default Shop;
