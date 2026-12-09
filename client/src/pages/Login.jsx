import { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import axios from "axios";
import { API_BASE_URL } from "../config/api";

function Login() {
  const navigate = useNavigate();
  const location = useLocation();

  const [form, setForm] = useState({
    email: "",
    password: "",
  });

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  };

  //*MERGE GUEST WISHLIST INTO USER ACCOUNT
  const mergeGuestWishlist = async (token) => {
    const guestWishlistKey = "TheCozyStitchGuestWishlist";

    try {
      const guestWishlist = JSON.parse(
        localStorage.getItem(guestWishlistKey) || "[]",
      );

      if (!Array.isArray(guestWishlist) || guestWishlist.length === 0) {
        return;
      }

      const uniqueProductIds = [
        ...new Set(
          guestWishlist
            .map((item) => Number(item.id || item.productId))
            .filter((id) => Number.isInteger(id) && id > 0),
        ),
      ];

      const results = await Promise.allSettled(
        uniqueProductIds.map((productId) =>
          axios.post(
            `${API_BASE_URL}/wishlist`,
            { productId },
            {
              headers: {
                Authorization: `Bearer ${token}`,
              },
            },
          ),
        ),
      );

      const failedIds = uniqueProductIds.filter(
        (_, index) => results[index].status === "rejected",
      );

      if (failedIds.length === 0) {
        localStorage.removeItem(guestWishlistKey);
      } else {
        const remainingItems = guestWishlist.filter((item) =>
          failedIds.includes(Number(item.id || item.productId)),
        );

        localStorage.setItem(guestWishlistKey, JSON.stringify(remainingItems));
      }
    } catch (error) {
      console.error("Guest wishlist merge error:", error);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    try {
      setLoading(true);

      const response = await axios.post(`${API_BASE_URL}/auth/login`, form);

      const token = response.data.token;
      const user = response.data.user;

      localStorage.setItem("token", token);
      localStorage.setItem("user", JSON.stringify(user));

      await mergeGuestWishlist(token);

      window.dispatchEvent(new Event("authChanged"));

      if (user.role?.toLowerCase() === "admin") {
        navigate("/admin", { replace: true });
      } else {
        const redirectTo = location.state?.from || "/";
        navigate(redirectTo, { replace: true });
      }
    } catch (err) {
      setError(
        err.response?.data?.message || "Login failed. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <span className="auth-eyebrow">WELCOME BACK</span>

      <h2>Sign in.</h2>

      <p className="auth-description">
        Sign in to explore your favourite handmade creations.
      </p>

      {error && <div className="auth-error">{error}</div>}

      <form onSubmit={handleSubmit}>
        <label htmlFor="login-email">EMAIL ADDRESS</label>

        <input
          id="login-email"
          type="email"
          name="email"
          placeholder="you@example.com"
          value={form.email}
          onChange={handleChange}
          autoComplete="email"
          required
        />

        <label htmlFor="login-password">PASSWORD</label>

        <input
          id="login-password"
          type="password"
          name="password"
          placeholder="Enter your password"
          value={form.password}
          onChange={handleChange}
          autoComplete="current-password"
          required
        />

        <div className="forgot-password-row">
          <Link
            to="/forgot-password"
            onClick={() => console.log("Forgot Password clicked")}
          >
            Forgot Password?
          </Link>
        </div>

        <button type="submit" disabled={loading}>
          {loading ? "SIGNING IN..." : "SIGN IN"}
        </button>
      </form>

      <p className="auth-switch">
        New to The Cozy Stitch? <Link to="/register">Create an account</Link>
      </p>
    </>
  );
}

export default Login;
