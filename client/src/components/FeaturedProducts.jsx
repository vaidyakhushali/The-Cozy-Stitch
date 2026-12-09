import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";
import { loadProducts } from "../utils/loadProducts";
import "../styles/FeaturedProducts.css";

function FeaturedProducts() {
  const galleryRef = useRef(null);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [requestVersion, setRequestVersion] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    const fetchFeaturedProducts = async () => {
      setLoading(true);
      setError("");

      try {
        setProducts(await loadProducts(controller.signal));
      } catch (loadError) {
        if (controller.signal.aborted) return;

        console.error("Featured product loading error:", loadError);
        setError("We couldn't load our creations right now.");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };

    fetchFeaturedProducts();

    return () => controller.abort();
  }, [requestVersion]);

  const moveGallery = (direction) => {
    const firstCard = galleryRef.current?.querySelector(
      ".featured-product-card",
    );

    if (!galleryRef.current || !firstCard) return;

    const gap = Number.parseFloat(
      window.getComputedStyle(galleryRef.current).columnGap,
    ) || 0;

    galleryRef.current.scrollBy({
      left: direction * (firstCard.getBoundingClientRect().width + gap),
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "auto"
        : "smooth",
    });
  };

  const formatPrice = (price) => `₹${Number(price).toLocaleString("en-IN")}`;

  return (
    <section
      className="featured-products"
      aria-labelledby="featured-products-title"
      aria-busy={loading}
    >
      <motion.div
        className="featured-products-heading"
        initial={{ opacity: 0, y: 28 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.3 }}
        transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
      >
        <div>
          <span className="featured-products-eyebrow">
            MADE SLOWLY, LOVED FOREVER
          </span>
          <h2 id="featured-products-title">
            Little pieces
            <br />
            <em>to fall for.</em>
          </h2>
        </div>

        <div className="featured-products-intro">
          <p>
            Every creation is made by hand, with its own little details and
            story. Find the one that feels like you.
          </p>
          <Link to="/shop" className="featured-products-all">
            SHOP ALL CREATIONS
            <ArrowUpRight size={16} />
          </Link>
        </div>
      </motion.div>

      {loading ? (
        <div className="featured-products-state" role="status">
          Finding your next favourite...
        </div>
      ) : error ? (
        <div className="featured-products-state" role="alert">
          <p>{error}</p>
          <button
            type="button"
            onClick={() => setRequestVersion((version) => version + 1)}
          >
            TRY AGAIN
          </button>
        </div>
      ) : products.length === 0 ? (
        <div className="featured-products-state">
          <p>New handmade creations are on their way.</p>
          <Link to="/shop">VISIT THE SHOP</Link>
        </div>
      ) : (
        <div className="featured-products-gallery-wrap">
          <div
            id="featured-products-gallery"
            className="featured-products-gallery"
            ref={galleryRef}
            role="region"
            tabIndex={0}
            aria-label="Featured handmade creations"
          >
            {products.slice(0, 8).map((product, index) => {
              const discount =
                product.oldPrice > product.price && product.oldPrice > 0
                  ? Math.round(
                      ((product.oldPrice - product.price) / product.oldPrice) *
                        100,
                    )
                  : 0;

              return (
                <motion.article
                  className="featured-product-card"
                  key={product.id}
                  initial={{ opacity: 0, y: 24 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.25 }}
                  transition={{
                    duration: 0.55,
                    delay: (index % 4) * 0.07,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  whileHover={{ y: -6, rotateX: 1 }}
                  style={{ transformPerspective: 900 }}
                >
                  <Link
                    className="featured-product-image"
                    to={`/product/${product.id}`}
                    aria-label={`View ${product.name}`}
                  >
                    {product.image ? (
                      <motion.img
                        src={product.image}
                        alt={product.name}
                        loading="lazy"
                        decoding="async"
                        whileHover={{ scale: 1.055 }}
                        transition={{ duration: 0.7 }}
                      />
                    ) : (
                      <span className="featured-product-image-placeholder">
                        THE COZY STITCH
                      </span>
                    )}
                    <span className="featured-product-tag">{product.tag}</span>
                    {discount > 0 && (
                      <span className="featured-product-discount">
                        {discount}% OFF
                      </span>
                    )}
                    <span className="featured-product-arrow">
                      <ArrowUpRight size={18} />
                    </span>
                  </Link>

                  <div className="featured-product-info">
                    <span>{product.category}</span>
                    <div>
                      <Link to={`/product/${product.id}`}>
                        <h3>{product.name}</h3>
                      </Link>
                      <p>
                        {formatPrice(product.price)}
                        {product.oldPrice > product.price && (
                          <del>{formatPrice(product.oldPrice)}</del>
                        )}
                      </p>
                    </div>
                  </div>
                </motion.article>
              );
            })}
          </div>

          <div className="featured-products-controls">
            <span>SWIPE TO DISCOVER</span>
            <div>
              <motion.button
                type="button"
                onClick={() => moveGallery(-1)}
                aria-label="Scroll to previous creations"
                aria-controls="featured-products-gallery"
                whileHover={{ x: -3 }}
                whileTap={{ scale: 0.94 }}
              >
                <ArrowLeft size={17} />
              </motion.button>
              <motion.button
                type="button"
                onClick={() => moveGallery(1)}
                aria-label="Scroll to more creations"
                aria-controls="featured-products-gallery"
                whileHover={{ x: 3 }}
                whileTap={{ scale: 0.94 }}
              >
                <ArrowRight size={17} />
              </motion.button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

export default FeaturedProducts;
