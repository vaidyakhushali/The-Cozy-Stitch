
import { useState } from "react";
import { motion } from "framer-motion";
import { ArrowRight, Mail } from "lucide-react";
import "../styles/Newsletter.css";

const API_BASE_URL = (
  import.meta.env.VITE_API_URL?.trim() ||
  (import.meta.env.DEV
    ? "http://localhost:5000/api"
    : "https://the-cozy-stitch-production.up.railway.app/api")
).replace(/\/+$/, "");

function Newsletter() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [messageType, setMessageType] = useState("");

  const handleSubscribe = async (e) => {
    e.preventDefault();

    if (!email.trim()) {
      setMessage("Please enter your email address.");
      setMessageType("error");
      return;
    }

    try {
      setLoading(true);
      setMessage("");

      const response = await fetch(
        `${API_BASE_URL}/newsletter/subscribe`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ email: email.trim() }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Subscription failed.");
      }

      setMessage(data.message);
      setMessageType("success");
      setEmail("");
    } catch (error) {
      setMessage(error.message || "Unable to subscribe. Please try again.");
      setMessageType("error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="newsletter-section">
      <motion.div
        className="newsletter-content"
        initial={{ opacity: 0, y: 35 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.8 }}
      >
        <span className="newsletter-label">
          A LITTLE LOVE IN YOUR INBOX
        </span>

        <h2>
          Stay in the loop
          <br />
          <span>of handmade magic.</span>
        </h2>

        <p>
          Discover our newest crochet creations, thoughtful gifting inspiration,
          exclusive offers and little moments from our handmade world.
        </p>

        <form className="newsletter-form" onSubmit={handleSubscribe}>
          <div className="newsletter-input-wrap">
            <Mail size={18} />

            <input
              type="email"
              placeholder="Enter your email address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              disabled={loading}
            />
          </div>

          <motion.button
            type="submit"
            whileHover={{ scale: 1.04 }}
            whileTap={{ scale: 0.96 }}
            disabled={loading}
          >
            {loading ? "JOINING..." : "JOIN US"}
            <ArrowRight size={16} />
          </motion.button>
        </form>

        {message && (
          <p className={`newsletter-message ${messageType}`} role="status">
            {message}
          </p>
        )}

        <span className="newsletter-note">
          Handmade happiness, delivered occasionally. No spam.
        </span>
      </motion.div>
    </section>
  );
}

export default Newsletter;
