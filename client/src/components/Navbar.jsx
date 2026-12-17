import { useCallback, useEffect, useRef, useState } from "react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import {
  House,
  Grid2X2,
  Heart,
  LogOut,
  Menu,
  ShoppingBag,
  User,
  X,
  Bell,
  CheckCheck,
  Package,
  LayoutDashboard,
  Store,
} from "lucide-react";
import { NavLink, Link, useNavigate } from "react-router-dom";
import { API_BASE_URL } from "../config/api";
import "../styles/Navbar.css";

const customerNavItems = [
  { name: "Home", path: "/" },
  { name: "Shop", path: "/shop" },
  { name: "Collections", path: "/collections" },
  { name: "Custom Orders", path: "/custom-orders" },
];

const adminNavItems = [
  { name: "Dashboard", path: "/admin" },
  { name: "Products", path: "/admin/products" },
];

function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const profileMenuRef = useRef(null);
  const [cartCount, setCartCount] = useState(0);
  const [scrolled, setScrolled] = useState(false);
  const [authVersion, setAuthVersion] = useState(0);

  const [notifications, setNotifications] = useState([]);
  const [notificationOpen, setNotificationOpen] = useState(false);
  const [notificationLoading, setNotificationLoading] = useState(false);

  const prefersReducedMotion = useReducedMotion();
  const navigate = useNavigate();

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

  const token = localStorage.getItem("token");
  const isAuthenticated = Boolean(token && user);
  const isAdmin = user?.role === "admin";

  const unreadCount = notifications.filter(
    (notification) => Number(notification.is_read) === 0,
  ).length;

  const currentNavItems = isAdmin ? adminNavItems : customerNavItems;

  //*FETCH NOTIFICATIONS
  const fetchNotifications = useCallback(async () => {
    if (!isAuthenticated) return;

    try {
      setNotificationLoading(true);

      const response = await fetch(`${API_BASE_URL}/notifications`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error("Unable to fetch notifications.");
      }

      const data = await response.json();
      setNotifications(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error("Fetch Notifications Error:", error.message);
    } finally {
      setNotificationLoading(false);
    }
  }, [isAuthenticated, token]);

  //*AUTH, CART AND SCROLL EVENTS
  useEffect(() => {
    if (!isAdmin) {
      document.body.classList.add("has-mobile-bottom-nav");
    } else {
      document.body.classList.remove("has-mobile-bottom-nav");
    }

    const updateAuth = () => {
      setAuthVersion((version) => version + 1);
    };

    const updateCartCount = () => {
      try {
        const cart = JSON.parse(
          localStorage.getItem("TheCozyStitchCart") || "[]",
        );

        setCartCount(
          cart.reduce((total, item) => total + Number(item.quantity || 1), 0),
        );
      } catch {
        setCartCount(0);
      }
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
    window.addEventListener("TheCozyStitchCartUpdated", updateCartCount);

    return () => {
      window.removeEventListener("storage", updateAuth);
      window.removeEventListener("focus", updateAuth);
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("storage", updateCartCount);
      window.removeEventListener("TheCozyStitchCartUpdated", updateCartCount);

      document.body.classList.remove("has-mobile-bottom-nav");
    };
  }, [isAdmin]);

  //*FETCH NOTIFICATIONS
  useEffect(() => {
    if (!isAuthenticated) return undefined;

    const initialFetchTimeout = window.setTimeout(fetchNotifications, 0);

    const refreshNotifications = () => {
      fetchNotifications();
    };

    window.addEventListener("focus", refreshNotifications);

    return () => {
      window.clearTimeout(initialFetchTimeout);
      window.removeEventListener("focus", refreshNotifications);
    };
  }, [authVersion, fetchNotifications, isAuthenticated]);

  //*CLOSE PROFILE MENU ON OUTSIDE CLICK OR ESCAPE
  useEffect(() => {
    if (!profileOpen) return undefined;

    const handlePointerDown = (event) => {
      if (
        profileMenuRef.current &&
        !profileMenuRef.current.contains(event.target)
      ) {
        setProfileOpen(false);
      }
    };

    const handleEscape = (event) => {
      if (event.key === "Escape") setProfileOpen(false);
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [profileOpen]);

  //*CLOSE MOBILE MENU
  useEffect(() => {
    if (!menuOpen) return undefined;

    const previousOverflow = document.body.style.overflow;

    const closeOnEscape = (event) => {
      if (event.key === "Escape") setMenuOpen(false);
    };

    const closeOnDesktopResize = () => {
      if (window.innerWidth > 1024) setMenuOpen(false);
    };

    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", closeOnEscape);
    window.addEventListener("resize", closeOnDesktopResize);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", closeOnEscape);
      window.removeEventListener("resize", closeOnDesktopResize);
    };
  }, [menuOpen]);

  const closeMenu = () => {
    setMenuOpen(false);
    setNotificationOpen(false);
    setProfileOpen(false);
  };

  //*LOGOUT
  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");

    setNotifications([]);
    setNotificationOpen(false);
    setProfileOpen(false);
    setAuthVersion((version) => version + 1);

    closeMenu();
    navigate("/");
  };

  //*MARK ONE NOTIFICATION AS READ
  const handleNotificationClick = async (notification) => {
    try {
      if (Number(notification.is_read) === 0) {
        const response = await fetch(
          `${API_BASE_URL}/notifications/${notification.id}/read`,
          {
            method: "PATCH",
            headers: {
              Authorization: `Bearer ${token}`,
            },
          },
        );

        if (!response.ok) {
          throw new Error("Unable to mark notification as read.");
        }

        setNotifications((previous) =>
          previous.map((item) =>
            item.id === notification.id ? { ...item, is_read: 1 } : item,
          ),
        );
      }

      setNotificationOpen(false);

      if (notification.link) {
        const destination =
          notification.link === "/order-history"
            ? "/orders"
            : notification.link;

        navigate(destination);
      }
    } catch (error) {
      console.error("Notification Read Error:", error.message);
    }
  };

  //*MARK ALL NOTIFICATIONS AS READ
  const handleMarkAllRead = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/notifications/read-all`, {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error("Unable to mark all notifications as read.");
      }

      setNotifications((previous) =>
        previous.map((item) => ({
          ...item,
          is_read: 1,
        })),
      );
    } catch (error) {
      console.error("Mark All Read Error:", error.message);
    }
  };

  //*FORMAT NOTIFICATION DATE
  const formatNotificationDate = (date) => {
    if (!date) return "";

    const notificationDate = new Date(date);

    if (Number.isNaN(notificationDate.getTime())) {
      return "";
    }

    return notificationDate.toLocaleString("en-IN", {
      day: "numeric",
      month: "short",
      hour: "numeric",
      minute: "2-digit",
    });
  };

  return (
    <>
      <div className="navbar-spacer" />

      <motion.header
        className={`navbar ${scrolled ? "navbar-scrolled" : ""} ${
          menuOpen ? "navbar-menu-open" : ""
        } ${isAdmin ? "navbar-admin" : "navbar-customer"}`}
        initial={{ opacity: 0, y: -25 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7 }}
      >
        <div className="navbar-inner">
          <Link
            to={isAdmin ? "/admin" : "/"}
            className="navbar-logo"
            onClick={closeMenu}
          >
            THE COZY STITCH
            <span>
              {isAdmin
                ? "ADMINISTRATION PANEL"
                : "HANDMADE WITH LOVE, STITCH BY STITCH"}
            </span>
          </Link>

          {/* DESKTOP NAVIGATION */}
          <nav className="navbar-links">
            {currentNavItems.map((item) => (
              <NavLink
                key={item.name}
                to={item.path}
                end={item.path === "/" || item.path === "/admin"}
                className={({ isActive }) =>
                  isActive ? "navbar-link active" : "navbar-link"
                }
              >
                {item.name}
              </NavLink>
            ))}
          </nav>

          {/* NAVIGATION ACTIONS */}
          <div className="navbar-actions">
            {!user ? (
              <Link to="/login" className="navbar-auth-link">
                LOGIN
              </Link>
            ) : (
              <>
                {/* NOTIFICATIONS */}
                <div className="navbar-notification-wrap">
                  <button
                    className={`navbar-notification-button ${
                      notificationOpen ? "notification-active" : ""
                    }`}
                    onClick={() => {
                      setNotificationOpen((previous) => !previous);
                      setMenuOpen(false);

                      if (!notificationOpen) {
                        fetchNotifications();
                      }
                    }}
                    aria-label={`Notifications, ${unreadCount} unread`}
                    aria-expanded={notificationOpen}
                  >
                    <Bell size={20} />

                    {unreadCount > 0 && (
                      <motion.span
                        key={unreadCount}
                        className="navbar-notification-count"
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                      >
                        {unreadCount > 99 ? "99+" : unreadCount}
                      </motion.span>
                    )}
                  </button>

                  <AnimatePresence>
                    {notificationOpen && (
                      <motion.div
                        className="navbar-notification-dropdown"
                        initial={
                          prefersReducedMotion
                            ? false
                            : { opacity: 0, y: -10, scale: 0.97 }
                        }
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -10, scale: 0.97 }}
                        transition={{
                          duration: prefersReducedMotion ? 0 : 0.2,
                        }}
                      >
                        <div className="notification-dropdown-header">
                          <div>
                            <h3>Notifications</h3>
                            <p>
                              {unreadCount > 0
                                ? `${unreadCount} unread notifications`
                                : "You're all caught up"}
                            </p>
                          </div>

                          <button
                            className="notification-close-button"
                            onClick={() => setNotificationOpen(false)}
                            aria-label="Close notifications"
                          >
                            <X size={18} />
                          </button>
                        </div>

                        {notifications.length > 0 && unreadCount > 0 && (
                          <button
                            className="notification-mark-all"
                            onClick={handleMarkAllRead}
                          >
                            <CheckCheck size={15} />
                            Mark all as read
                          </button>
                        )}

                        <div className="notification-list">
                          {notificationLoading ? (
                            <div className="notification-empty">
                              Loading notifications...
                            </div>
                          ) : notifications.length === 0 ? (
                            <div className="notification-empty">
                              <Bell size={28} />
                              <h4>No notifications yet</h4>
                              <p>We'll let you know when something happens.</p>
                            </div>
                          ) : (
                            notifications.map((notification) => (
                              <button
                                key={notification.id}
                                className={`notification-item ${
                                  Number(notification.is_read) === 0
                                    ? "notification-unread"
                                    : ""
                                }`}
                                onClick={() =>
                                  handleNotificationClick(notification)
                                }
                              >
                                <span className="notification-item-dot" />

                                <span className="notification-item-content">
                                  <strong>{notification.title}</strong>
                                  <span>{notification.message}</span>
                                  <small>
                                    {formatNotificationDate(
                                      notification.created_at,
                                    )}
                                  </small>
                                </span>
                              </button>
                            ))
                          )}
                        </div>

                        <Link
                          to={isAdmin ? "/admin" : "/orders"}
                          className="notification-footer-link"
                          onClick={() => setNotificationOpen(false)}
                        >
                          {isAdmin ? "Back to Dashboard" : "View My Orders"}
                        </Link>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {!isAdmin ? (
                  <div className="navbar-profile-wrap" ref={profileMenuRef}>
                    <button
                      type="button"
                      className={`navbar-profile-trigger ${profileOpen ? "profile-trigger-active" : ""}`}
                      onClick={() => {
                        setProfileOpen((previous) => !previous);
                        setNotificationOpen(false);
                        setMenuOpen(false);
                      }}
                      aria-label="Open account menu"
                      aria-haspopup="menu"
                      aria-expanded={profileOpen}
                      aria-controls="navbar-profile-menu"
                    >
                      <span className="navbar-profile-avatar">
                        <User size={17} />
                      </span>
                      <span className="navbar-profile-trigger-label">
                        ACCOUNT
                      </span>
                      <span
                        className={`navbar-profile-chevron ${profileOpen ? "is-open" : ""}`}
                      />
                    </button>

                    <AnimatePresence>
                      {profileOpen && (
                        <motion.div
                          id="navbar-profile-menu"
                          className="navbar-profile-dropdown"
                          role="menu"
                          initial={
                            prefersReducedMotion
                              ? false
                              : { opacity: 0, y: -8, scale: 0.98 }
                          }
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={{ opacity: 0, y: -8, scale: 0.98 }}
                          transition={{
                            duration: prefersReducedMotion ? 0 : 0.18,
                          }}
                        >
                          <div className="navbar-profile-dropdown-heading">
                            <span className="navbar-profile-avatar dropdown-avatar">
                              <User size={17} />
                            </span>
                            <span>
                              <strong>
                                {user?.name || user?.full_name || "My Account"}
                              </strong>
                              <small>Manage your account</small>
                            </span>
                          </div>

                          <Link
                            to="/profile"
                            role="menuitem"
                            className="navbar-profile-menu-link"
                            onClick={() => setProfileOpen(false)}
                          >
                            <User size={16} />
                            <span>My Profile</span>
                          </Link>
                          <Link
                            to="/orders"
                            role="menuitem"
                            className="navbar-profile-menu-link"
                            onClick={() => setProfileOpen(false)}
                          >
                            <Package size={16} />
                            <span>My Orders</span>
                          </Link>
                          <Link
                            to="/wishlist"
                            role="menuitem"
                            className="navbar-profile-menu-link"
                            onClick={() => setProfileOpen(false)}
                          >
                            <Heart size={16} />
                            <span>My Wishlist</span>
                          </Link>
                          <button
                            type="button"
                            role="menuitem"
                            className="navbar-profile-menu-link profile-logout-link"
                            onClick={handleLogout}
                          >
                            <LogOut size={16} />
                            <span>Logout</span>
                          </button>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                ) : (
                  <button
                    className="navbar-logout-button"
                    onClick={handleLogout}
                  >
                    <LogOut size={15} />
                    LOGOUT
                  </button>
                )}
              </>
            )}

            {/* CUSTOMER-ONLY ACTIONS */}
            {!isAdmin && (
              <>
                <Link
                  to={user ? "/profile" : "/login"}
                  className="navbar-mobile-account"
                  aria-label={user ? "My profile" : "Sign in"}
                >
                  <User size={19} />
                </Link>

                <Link to="/cart" className="navbar-cart">
                  <ShoppingBag size={17} />
                  <span></span>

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
              </>
            )}

            {/* ADMIN STORE SHORTCUT */}
            {isAdmin && (
              <Link to="/" className="navbar-admin-store">
                <Store size={17} />
                <span>VIEW STORE</span>
              </Link>
            )}

            <button
              className="navbar-menu-button"
              onClick={() => {
                setMenuOpen((previous) => !previous);
                setProfileOpen(false);
                setNotificationOpen(false);
              }}
              aria-label="Toggle menu"
              aria-expanded={menuOpen}
              aria-controls="navbar-mobile-menu"
            >
              {menuOpen ? <X size={23} /> : <Menu size={23} />}
            </button>
          </div>
        </div>
      </motion.header>

      {/* MOBILE MENU */}
      <AnimatePresence>
        {menuOpen && (
          <motion.nav
            className="navbar-mobile-menu"
            id="navbar-mobile-menu"
            aria-label="Additional navigation"
            initial={prefersReducedMotion ? false : { opacity: 0, y: -16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            transition={{
              duration: prefersReducedMotion ? 0 : 0.35,
              ease: [0.22, 1, 0.36, 1],
            }}
          >
            <p className="mobile-menu-heading">
              {isAdmin ? "ADMINISTRATION" : "YOUR ACCOUNT"}
            </p>

            {isAdmin ? (
              <>
                <Link to="/admin" className="mobile-link" onClick={closeMenu}>
                  <LayoutDashboard size={17} />
                  Dashboard
                </Link>

                <Link
                  to="/admin/products"
                  className="mobile-link"
                  onClick={closeMenu}
                >
                  <Package size={17} />
                  Manage Products
                </Link>

                <Link to="/" className="mobile-link" onClick={closeMenu}>
                  <Store size={17} />
                  View Store
                </Link>
              </>
            ) : (
              <>
                {user && (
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
                  </>
                )}

                {!user && (
                  <>
                    <Link
                      to="/login"
                      className="mobile-link"
                      onClick={closeMenu}
                    >
                      Login
                    </Link>
                    
                    <Link
                      to="/custom-orders"
                      className="mobile-link"
                      onClick={closeMenu}
                    >
                      <ShoppingBag size={17} />
                      Custom Orders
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
              </>
            )}

            {user && (
              <button
                className="mobile-link navbar-mobile-logout"
                onClick={handleLogout}
              >
                <LogOut size={17} />
                Logout
              </button>
            )}
          </motion.nav>
        )}
      </AnimatePresence>

      {/* CUSTOMER MOBILE BOTTOM NAVIGATION */}
      {!isAdmin && (
        <nav className="mobile-bottom-nav" aria-label="Mobile navigation">
          <NavLink
            to="/"
            end
            className="mobile-bottom-nav-link"
            onClick={closeMenu}
          >
            <House size={19} />
            <span>Home</span>
          </NavLink>

          <NavLink
            to="/shop"
            className="mobile-bottom-nav-link"
            onClick={closeMenu}
          >
            <Grid2X2 size={19} />
            <span>Shop</span>
          </NavLink>

          <NavLink
            to="/wishlist"
            className="mobile-bottom-nav-link"
            onClick={closeMenu}
          >
            <Heart size={19} />
            <span>Wishlist</span>
          </NavLink>

          <NavLink
            to="/cart"
            className="mobile-bottom-nav-link"
            onClick={closeMenu}
          >
            <span className="mobile-bottom-nav-icon">
              <ShoppingBag size={19} />
              {cartCount > 0 && (
                <span className="mobile-bottom-nav-count">{cartCount}</span>
              )}
            </span>
            <span>Cart</span>
          </NavLink>

          <NavLink
            to={user ? "/profile" : "/login"}
            className="mobile-bottom-nav-link"
            onClick={closeMenu}
          >
            <User size={19} />
            <span>Profile</span>
          </NavLink>
        </nav>
      )}
    </>
  );
}

export default Navbar;
