
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";
import "../styles/Auth.css";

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

    if (form.password !== form.confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    if (form.password.length < 6) {
      setError("Password must contain at least 6 characters.");
      return;
    }

    try {
      setLoading(true);

      const response = await axios.post(
        "http://localhost:5000/api/auth/register",
        {
          name: form.name.trim(),
          email: form.email.trim().toLowerCase(),
          password: form.password,
        }
      );

      alert(
        response.data.message ||
        "Your account has been created successfully!"
      );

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
    <div className="auth-page">

      <div className="auth-image">
        <div className="auth-image-content">

          <span>HANDMADE, FROM THE HEART</span>

          <h1>
            Little things
            <br />
            made with love.
          </h1>

          <p>
            Join our cozy world of thoughtful handmade creations.
          </p>

        </div>
      </div>

      <div className="auth-form-side">

        <Link to="/" className="auth-brand">
          THE COZY STITCH
        </Link>

        <div className="auth-form-container">

          <span className="auth-eyebrow">
            WELCOME TO OUR WORLD
          </span>

          <h2>Create an account.</h2>

          <p className="auth-description">
            Become part of our little handmade community.
          </p>

          {error && (
            <div className="auth-error">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit}>

            <label>FULL NAME</label>

            <input
              type="text"
              name="name"
              placeholder="Your name"
              value={form.name}
              onChange={handleChange}
              required
            />

            <label>EMAIL ADDRESS</label>

            <input
              type="email"
              name="email"
              placeholder="you@example.com"
              value={form.email}
              onChange={handleChange}
              required
            />

            <label>PASSWORD</label>

            <input
              type="password"
              name="password"
              placeholder="At least 6 characters"
              value={form.password}
              onChange={handleChange}
              minLength="6"
              required
            />

            <label>CONFIRM PASSWORD</label>

            <input
              type="password"
              name="confirmPassword"
              placeholder="Enter password again"
              value={form.confirmPassword}
              onChange={handleChange}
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

        </div>
      </div>
    </div>
  );
}

export default Register;
