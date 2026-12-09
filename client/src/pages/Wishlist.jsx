import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Heart, ShoppingBag, Trash2 } from "lucide-react";
import { fetchWishlist, removeWishlistItem } from "../utils/wishlist";
import "../styles/Wishlist.css";

function Wishlist() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadWishlist = async () => {
      try {
        const data = await fetchWishlist();
        setProducts(Array.isArray(data) ? data : []);
      } catch (err) {
        setError(err.message || "Unable to load your wishlist.");
      } finally {
        setLoading(false);
      }
    };

    loadWishlist();
  }, []);

  const handleRemove = async (productId) => {
    try {
      await removeWishlistItem(productId);
      setProducts((current) =>
        current.filter((product) => product.id !== productId),
      );
    } catch (err) {
      setError(err.message || "Unable to remove product.");
    }
  };

  if (loading) {
    return <div className="wishlist-message">Loading your wishlist...</div>;
  }

  return (
    <section className="wishlist-page">
      <div className="wishlist-heading">
        <span>YOUR PERSONAL COLLECTION</span>
        <h1>My Wishlist</h1>
        <p>Your favourite handmade pieces, saved in one place.</p>
      </div>

      {error && <p className="wishlist-error">{error}</p>}

      {products.length === 0 ? (
        <div className="wishlist-empty">
          <Heart size={42} />
          <h2>Your wishlist is waiting</h2>
          <p>Save the pieces you love and find them here anytime.</p>
          <Link to="/shop" className="wishlist-shop-btn">
            Explore Collection <ShoppingBag size={17} />
          </Link>
        </div>
      ) : (
        <>
          <div className="wishlist-count">
            {products.length} SAVED {products.length === 1 ? "ITEM" : "ITEMS"}
          </div>

          <div className="wishlist-grid">
            {products.map((product) => (
              <article className="wishlist-card" key={product.id}>
                <Link to={`/product/${product.id}`} className="wishlist-image">
                  <img src={product.image} alt={product.name} />
                </Link>

                <button
                  className="wishlist-remove"
                  onClick={() => handleRemove(product.id)}
                  aria-label={`Remove ${product.name} from wishlist`}
                >
                  <Trash2 size={17} />
                </button>

                <div className="wishlist-info">
                  <span>{product.category}</span>
                  <h3>{product.name}</h3>
                  <div className="wishlist-price">
                    <strong>₹{Number(product.price).toFixed(0)}</strong>
                    {product.old_price && (
                      <del>₹{Number(product.old_price).toFixed(0)}</del>
                    )}
                  </div>
                  <p
                    className={
                      Number(product.stock) > 0 ? "in-stock" : "out-stock"
                    }
                  >
                    {Number(product.stock) > 0
                      ? "In Stock"
                      : "Currently Unavailable"}
                  </p>
                  <Link
                    to={`/product/${product.id}`}
                    className="wishlist-view-btn"
                  >
                    View Product
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </>
      )}
    </section>
  );
}

export default Wishlist;
