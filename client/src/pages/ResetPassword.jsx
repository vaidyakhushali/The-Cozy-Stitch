import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import axios from "axios";
import { CheckCircle, ArrowLeft } from "lucide-react";
import { API_BASE_URL } from "../config/api";

function ResetPassword() {
  const { token } = useParams();
  const navigate = useNavigate();

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (password.length < 6) {
      setError("Password must contain at least 6 characters.");
      return;
    }

    if (new TextEncoder().encode(password).length > 72) {
      setError("Password must not exceed 72 bytes.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    try {
      setLoading(true);

      const response = await axios.post(`${API_BASE_URL}/auth/reset-password`, {
        token,
        password,
      });

      setSuccess(response.data.message);
      setPassword("");
      setConfirmPassword("");

      setTimeout(() => {
        navigate("/login", { replace: true });
      }, 2500);
    } catch (err) {
      const errorMessage = err.response?.data?.message;

      if (
        errorMessage?.toLowerCase().includes("reuse") ||
        errorMessage?.toLowerCase().includes("current password")
      ) {
        setError(
          "You cannot reuse your current password. Please choose a different password.",
        );
      } else {
        setError(
          errorMessage || "Unable to reset your password. Please try again.",
        );
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <span className="auth-eyebrow">SECURE YOUR ACCOUNT</span>

      <h2>New password.</h2>

      <p className="auth-description">
        Create a strong new password for your The Cozy Stitch account.
      </p>

      {error && <div className="auth-error">{error}</div>}

      {success && (
        <div className="auth-success">
          <CheckCircle size={18} />
          <span>{success} Redirecting to login...</span>
        </div>
      )}

      {!success && (
        <form onSubmit={handleSubmit}>
          <label htmlFor="new-password">NEW PASSWORD</label>

          <input
            id="new-password"
            type="password"
            placeholder="Enter new password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="new-password"
            required
            minLength={6}
          />

          <label htmlFor="confirm-password">CONFIRM NEW PASSWORD</label>

          <input
            id="confirm-password"
            type="password"
            placeholder="Confirm new password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            autoComplete="new-password"
            required
          />

          <button type="submit" disabled={loading}>
            {loading ? "UPDATING PASSWORD..." : "RESET PASSWORD"}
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

export default ResetPassword;
