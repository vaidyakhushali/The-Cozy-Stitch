
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";
import { API_BASE_URL } from "../config/api";

function Register() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
  });

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    //*CHECK PASSWORD MATCH
    if (form.password !== form.confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    //* CHECK PASSWORD LENGTH
    if (form.password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    try {
      setLoading(true);

      await axios.post(
        `${API_BASE_URL}/auth/register`,
        {
          name: form.name.trim(),
          email: form.email.trim().toLowerCase(),
          password: form.password,
        }
      );

      alert("Account created successfully! Please sign in.");

      navigate("/login", { replace: true });

    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Registration failed. Please try again." 
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <span className="auth-eyebrow">
        JOIN OUR COMMUNITY
      </span>

      <h2>Create account.</h2>

      <p className="auth-description">
        Become a part of The Cozy Stitch and discover
        thoughtfully handmade creations.
      </p>

      {error && (
        <div className="auth-error">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit}>

        <label htmlFor="register-name">
          FULL NAME
        </label>

        <input
          id="register-name"
          type="text"
          name="name"
          placeholder="Enter your full name"
          value={form.name}
          onChange={handleChange}
          autoComplete="name"
          required
        />

        <label htmlFor="register-email">
          EMAIL ADDRESS
        </label>

        <input
          id="register-email"
          type="email"
          name="email"
          placeholder="you@example.com"
          value={form.email}
          onChange={handleChange}
          autoComplete="email"
          required
        />

        <label htmlFor="register-password">
          PASSWORD
        </label>

        <input
          id="register-password"
          type="password"
          name="password"
          placeholder="Create a password"
          value={form.password}
          onChange={handleChange}
          autoComplete="new-password"
          minLength={6}
          required
        />

        <label htmlFor="register-confirm-password">
          CONFIRM PASSWORD
        </label>

        <input
          id="register-confirm-password"
          type="password"
          name="confirmPassword"
          placeholder="Re-enter your password"
          value={form.confirmPassword}
          onChange={handleChange}
          autoComplete="new-password"
          required
        />

        <button type="submit" disabled={loading}>
          {loading ? "CREATING ACCOUNT..." : "CREATE ACCOUNT"}
        </button>

      </form>

      <p className="auth-switch">
        Already have an account?{" "}
        <Link to="/login">
          Sign in
        </Link>
      </p>
    </>
  );
}

export default Register;
