
import { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import axios from "axios";
import "../styles/Auth.css";

function Login() {
    const navigate = useNavigate();
    const location = useLocation();

    const [form, setForm] = useState({
        email: "",
        password: ""
    });

    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const handleChange = (e) => {
        setForm({
            ...form,
            [e.target.name]: e.target.value
        });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");

        try {
            setLoading(true);

            const response = await axios.post(
                "http://localhost:5000/api/auth/login",
                form
            );

            // SAVE AUTHENTICATION DETAILS
            localStorage.setItem("token", response.data.token);
            localStorage.setItem(
                "user",
                JSON.stringify(response.data.user)
            );

            // REFRESH NAVBAR AND FOOTER
            window.dispatchEvent(new Event("authChanged"));

            alert("Welcome back to The Cozy Stitch!");

            // RETURN TO THE PAGE THAT REQUIRED LOGIN
            const redirectTo = location.state?.from || "/";

            navigate(redirectTo, { replace: true });

        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Login failed. Please try again."
            );
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="auth-page">

            <div className="auth-image">
                <div className="auth-image-content">
                    <span>HANDMADE WITH LOVE</span>

                    <h1>
                        Come back<br />
                        to the cozy.
                    </h1>

                    <p>
                        Your little world of handmade happiness awaits.
                    </p>
                </div>
            </div>

            <div className="auth-form-side">

                <Link to="/" className="auth-brand">
                    THE COZY STITCH
                </Link>

                <div className="auth-form-container">

                    <span className="auth-eyebrow">
                        WELCOME BACK
                    </span>

                    <h2>Sign in.</h2>

                    <p className="auth-description">
                        Sign in to explore your favourite handmade creations.
                    </p>

                    {error && (
                        <div className="auth-error">
                            {error}
                        </div>
                    )}

                    <form onSubmit={handleSubmit}>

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
                            placeholder="Enter your password"
                            value={form.password}
                            onChange={handleChange}
                            required
                        />

                        <button type="submit" disabled={loading}>
                            {loading ? "SIGNING IN..." : "SIGN IN"}
                        </button>

                    </form>

                    <p className="auth-switch">
                        New to The Cozy Stitch?{" "}
                        <Link to="/register">
                            Create an account
                        </Link>
                    </p>

                </div>
            </div>

        </div>
    );
}

export default Login;
