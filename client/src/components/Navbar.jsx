
import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ShoppingBag, Menu, X, User, LogOut } from "lucide-react";
import { NavLink, Link, useNavigate } from "react-router-dom";
import "../styles/Navbar.css";

const navItems = [
  { name: "Home", path: "/" },
  { name: "Shop", path: "/shop" },
  { name: "Collections", path: "/collections" },
];

function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [cartCount, setCartCount] = useState(0);
  const [scrolled, setScrolled] = useState(false);
  const [, setAuthVersion] = useState(0);

  const navigate = useNavigate();

  useEffect(() => {
    const updateAuth = () => {
      setAuthVersion((version) => version + 1);
    };

    const updateCartCount = () => {
      const cart = JSON.parse(
        localStorage.getItem("theCozyStitchCart") || "[]"
      );

      setCartCount(
        cart.reduce(
          (total, item) => total + Number(item.quantity || 1),
          0
        )
      );
    };

    const handleScroll = () => {
      setScrolled(window.scrollY > 40);
    };

    updateCartCount();
    handleScroll();

    window.addEventListener("storage", updateAuth);
    window.addEventListener("focus", updateAuth);
    window.addEventListener("scroll", handleScroll);
    window.addEventListener("storage", updateCartCount);
    window.addEventListener("theCozyStitchCartUpdated", updateCartCount);

    return () => {
      window.removeEventListener("storage", updateAuth);
      window.removeEventListener("focus", updateAuth);
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("storage", updateCartCount);
      window.removeEventListener(
        "theCozyStitchCartUpdated",
        updateCartCount
      );
    };
  }, []);

  const user = (() => {
    const token = localStorage.getItem("token");
    const savedUser = localStorage.getItem("user");

    if (token && savedUser) {
      try {
        return JSON.parse(savedUser);
      } catch {
        return null;
      }
    }

    return null;
  })();

  const closeMenu = () => setMenuOpen(false);

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");

    setAuthVersion((version) => version + 1);
    closeMenu();
    navigate("/");
  };

  const isAdmin = user?.role === "admin";

  return (
    <motion.header
      className={`navbar ${scrolled ? "navbar-scrolled" : ""}`}
      initial={{ opacity: 0, y: -25 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.7 }}
    >
      <div className="navbar-inner">
        <Link to="/" className="navbar-logo" onClick={closeMenu}>
          THE COZY STITCH
          <span>HANDMADE WITH LOVE, STITCH BY STITCH</span>
        </Link>

        <nav className="navbar-links">
          {navItems.map((item) => (
            <NavLink
              key={item.name}
              to={item.path}
              end={item.path === "/"}
              className={({ isActive }) =>
                isActive ? "navbar-link active" : "navbar-link"
              }
            >
              {item.name}
            </NavLink>
          ))}

          {user && (
            <NavLink
              to="/orders"
              className={({ isActive }) =>
                isActive ? "navbar-link active" : "navbar-link"
              }
            >
              My Orders
            </NavLink>
          )}

          {isAdmin && (
            <NavLink
              to="/admin"
              className={({ isActive }) =>
                isActive ? "navbar-link active" : "navbar-link"
              }
            >
              Admin
            </NavLink>
          )}
        </nav>

        <div className="navbar-actions">
          {!user ? (
            <>
              <Link to="/login" className="navbar-auth-link">
                LOGIN
              </Link>

              <Link to="/register" className="navbar-register-link">
                REGISTER
              </Link>
            </>
          ) : (
            <>
              <Link to="/profile" className="navbar-profile-link">
                <User size={16} />
                MY PROFILE
              </Link>

              <button
                className="navbar-logout-button"
                onClick={handleLogout}
              >
                <LogOut size={15} />
                LOGOUT
              </button>
            </>
          )}

          <Link to="/cart" className="navbar-cart">
            <ShoppingBag size={17} />
            <span>CART</span>

            {cartCount > 0 && (
              <motion.span
                key={cartCount}
                className="navbar-cart-count"
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
              >
                {cartCount}
              </motion.span>
            )}
          </Link>

          <button
            className="navbar-menu-button"
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label="Toggle menu"
          >
            {menuOpen ? <X size={23} /> : <Menu size={23} />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {menuOpen && (
          <motion.div
            className="navbar-mobile-menu"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
          >
            {navItems.map((item) => (
              <NavLink
                key={item.name}
                to={item.path}
                onClick={closeMenu}
                className="mobile-link"
              >
                {item.name}
              </NavLink>
            ))}

            {user ? (
              <>
                <Link
                  to="/orders"
                  className="mobile-link"
                  onClick={closeMenu}
                >
                  My Orders
                </Link>

                <Link
                  to="/profile"
                  className="mobile-link"
                  onClick={closeMenu}
                >
                  My Profile
                </Link>

                {isAdmin && (
                  <Link
                    to="/admin"
                    className="mobile-link"
                    onClick={closeMenu}
                  >
                    Admin Dashboard
                  </Link>
                )}

                <button
                  className="mobile-link navbar-mobile-logout"
                  onClick={handleLogout}
                >
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="mobile-link"
                  onClick={closeMenu}
                >
                  Login
                </Link>

                <Link
                  to="/register"
                  className="mobile-link"
                  onClick={closeMenu}
                >
                  Create Account
                </Link>
              </>
            )}

            <Link
              to="/cart"
              className="mobile-link"
              onClick={closeMenu}
            >
              Shopping Bag ({cartCount})
            </Link>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.header>
  );
}

export default Navbar;
