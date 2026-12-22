import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Heart } from "lucide-react";
import { Link } from "react-router-dom";
import "../styles/Footer.css";
import "../styles/MobileFooter.css";

const footerReveal = {
  hidden: { opacity: 0, y: 22 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.65, ease: [0.22, 1, 0.36, 1] },
  },
};

function Footer() {
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("user") || "null");
    } catch {
      return null;
    }
  });

  //*UPDATE FOOTER WHEN LOGIN OR LOGOUT HAPPENS
  useEffect(() => {
    const updateUser = () => {
      try {
        setUser(JSON.parse(localStorage.getItem("user") || "null"));
      } catch {
        setUser(null);
      }
    };

    window.addEventListener("storage", updateUser);
    window.addEventListener("authChanged", updateUser);

    return () => {
      window.removeEventListener("storage", updateUser);
      window.removeEventListener("authChanged", updateUser);
    };
  }, []);

  return (
    <footer className="footer-section">
      <motion.div
        className="footer-main"
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: 0.15 }}
        variants={{
          hidden: {},
          visible: { transition: { staggerChildren: 0.09 } },
        }}
      >
        <motion.div className="footer-brand" variants={footerReveal}>
          <Link to="/" className="footer-logo">
            <Heart size={25} />
            THE COZY STITCH
          </Link>

          <p>
            Little things, made with love. Thoughtfully handcrafted crochet
            creations to bring warmth, charm and happiness into everyday
            moments.
          </p>

          <div className="footer-socials">
            <span>HANDMADE WITH LOVE ♡</span>
          </div>
        </motion.div>

        <motion.div className="footer-column" variants={footerReveal}>
          <h3>EXPLORE</h3>
          <Link to="/">Home</Link>
          <Link to="/shop">Shop Creations</Link>
          <Link to="/collections">Collections</Link>
        </motion.div>

        <motion.div className="footer-column" variants={footerReveal}>
          <h3>{user ? "YOUR ACCOUNT" : "JOIN OUR WORLD"}</h3>

          {user ? (
            <>
              <Link to="/profile">My Profile</Link>
              <Link to="/orders">My Orders</Link>
              <Link to="/cart">Shopping Bag</Link>
              {user.role?.toLowerCase() === "admin" && (
                <Link to="/admin">Admin Dashboard</Link>
              )}
            </>
          ) : (
            <>
              <Link to="/login">Sign In</Link>
              <Link to="/register">Create Account</Link>
              <Link to="/cart">Shopping Bag</Link>
            </>
          )}
        </motion.div>

        <motion.div
          className="footer-column footer-contact"
          variants={footerReveal}
        >
          <h3>A LITTLE NOTE</h3>

          <p>
            Every creation is made one stitch at a time, with patience, care and
            a whole lot of love.
          </p>

          <span className="footer-handmade-note">
            Made slowly. Loved forever.
          </span>

          <span className="footer-stitch-note">✦ STITCHED WITH LOVE ✦</span>
        </motion.div>
      </motion.div>

      <div className="footer-bottom">
        <p>
          © {new Date().getFullYear()} The Cozy Stitch. All rights reserved.
        </p>

        {/* <div>
          <Link to="/privacy">Privacy Policy</Link>
          <Link to="/terms">Terms & Conditions</Link>
        </div> */}

        <span>MADE WITH LOVE ♡</span>
      </div>
    </footer>
  );
}

export default Footer;
