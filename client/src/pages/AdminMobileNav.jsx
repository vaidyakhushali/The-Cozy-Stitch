import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  Bell,
  Heart,
  Menu,
  X,
  LayoutDashboard,
  ShoppingBag,
  Package,
  Boxes,
} from "lucide-react";

const items = [
  { label: "Overview", path: "/admin", icon: LayoutDashboard, key: "overview" },
  { label: "Orders", path: "/admin/orders", icon: ShoppingBag, key: "orders" },
  {
    label: "Products",
    path: "/admin/products",
    icon: Package,
    key: "products",
  },
  {
    label: "Inventory",
    path: "/admin/inventory",
    icon: Boxes,
    key: "inventory",
  },
  {
    label: "Custom Orders",
    path: "/admin/custom-orders",
    icon: Package,
    key: "custom-orders",
  },
  
];

export default function AdminMobileNav({ active = "overview" }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();
  const current =
    items.find((item) => item.path === location.pathname)?.key || active;

  return (
    <>
      <header className="admin-mobile-topbar">
        <Link
          to="/admin"
          className="admin-mobile-brand"
          onClick={() => setMenuOpen(false)}
        >
          <span className="admin-mobile-brand-icon">
            <Heart size={19} />
          </span>
          <span>
            <strong>THE COZY STITCH</strong>
            <small>ADMIN PANEL</small>
          </span>
        </Link>
        <div className="admin-mobile-top-actions">
          <Link
            to="/admin#notifications"
            className="admin-mobile-icon-btn"
            aria-label="Notifications"
          >
            <Bell size={21} />
          </Link>
          <button
            type="button"
            className={`admin-mobile-icon-btn ${menuOpen ? "is-open" : ""}`}
            onClick={() => setMenuOpen((v) => !v)}
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
          >
            {menuOpen ? <X size={23} /> : <Menu size={23} />}
          </button>
        </div>
      </header>

      {menuOpen && (
        <button
          className="admin-mobile-menu-backdrop"
          aria-label="Close navigation menu"
          onClick={() => setMenuOpen(false)}
        />
      )}
      <nav
        className={`admin-mobile-menu ${menuOpen ? "is-open" : ""}`}
        aria-label="Admin navigation"
      >
        <span className="admin-mobile-menu-label">WORKSPACE</span>
        {items.map(({ label, path, icon: Icon, key }) => (
          <Link
            key={key}
            to={path}
            className={current === key ? "active" : ""}
            onClick={() => setMenuOpen(false)}
          >
            <Icon size={18} />
            <span>{label}</span>
          </Link>
        ))}
        <Link
          to="/"
          className="admin-mobile-store-link"
          onClick={() => setMenuOpen(false)}
        >
          Visit Store <span>↗</span>
        </Link>
      </nav>

      <nav
        className="admin-mobile-bottom-nav"
        aria-label="Admin quick navigation"
      >
        {items.map(({ label, path, icon: Icon, key }) => (
          <Link
            key={key}
            to={path}
            className={current === key ? "active" : ""}
            aria-current={current === key ? "page" : undefined}
          >
            <Icon size={20} strokeWidth={current === key ? 2.2 : 1.7} />
            <span>{label}</span>
          </Link>
        ))}
      </nav>
    </>
  );
}
