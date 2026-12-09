import { useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import { ArrowLeft, CheckCircle } from "lucide-react";
import { API_BASE_URL } from "../config/api";

function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();

    setMessage("");
    setError("");

    try {
      setLoading(true);

      const response = await axios.post(
        `${API_BASE_URL}/auth/forgot-password`,
        { email: email.trim().toLowerCase() },
      );

      setMessage(response.data.message);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to process your request. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <span className="auth-eyebrow">ACCOUNT RECOVERY</span>

      <h2>Forgot password?</h2>

      <p className="auth-description">
        Don't worry! Enter your registered email address and we'll send you a
        link to reset your password.
      </p>

      {message && (
        <div className="auth-success">
          <CheckCircle size={18} />
          <span>{message}</span>
        </div>
      )}

      {error && <div className="auth-error">{error}</div>}

      {!message && (
        <form onSubmit={handleSubmit}>
          <label htmlFor="forgot-email">EMAIL ADDRESS</label>

          <input
            id="forgot-email"
            type="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            required
          />

          <button type="submit" disabled={loading}>
            {loading ? "SENDING LINK..." : "SEND RESET LINK"}
          </button>
        </form>
      )}

      <p className="auth-switch">
        <Link to="/login">
          <ArrowLeft size={14} style={{ verticalAlign: "middle" }} /> Back to
          Login
        </Link>
      </p>
    </>
  );
}

export default ForgotPassword;
