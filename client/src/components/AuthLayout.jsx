import { Outlet, useLocation, Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft } from "lucide-react";
import "../styles/Auth.css";

function AuthLayout() {
  const location = useLocation();
  const isRegister = location.pathname === "/register";

  return (
    <main className="auth-page">
      <div
        className={`auth-card ${isRegister ? "register-mode" : "login-mode"}`}
      >
        <Link to="/" className="auth-home-link" aria-label="Back to home">
          <ArrowLeft size={17} aria-hidden="true" />
          <span>Home</span>
        </Link>

        {/* BRAND - INDEPENDENT OF THE ANIMATED PANELS  */}
        <Link to="/" className="auth-brand">
          THE COZY STITCH
        </Link>

        {/* * FORM SECTION  */}
        <motion.section
          className={`auth-form-side ${
            isRegister ? "form-right" : "form-left"
          }`}
          key={isRegister ? "register" : "login"}
          initial={{
            opacity: 0,
            x: isRegister ? 25 : -25,
          }}
          animate={{
            opacity: 1,
            x: 0,
          }}
          transition={{
            duration: 0.55,
            delay: 0.2,
          }}
        >
          <div className="auth-form-container">
            <Outlet />
          </div>
        </motion.section>

        {/* DIAGONAL CURTAIN PANEL */}

        <motion.aside
          className="auth-curtain"
          initial={false}
          animate={{
            left: isRegister ? "0%" : "45%",
            clipPath: isRegister
              ? "polygon(0 0, 100% 0, 90% 100%, 0 100%)"
              : "polygon(10% 0, 100% 0, 100% 100%, 18% 100%)",
          }}
          transition={{
            duration: 0.95,
            ease: [0.76, 0, 0.24, 1],
          }}
        >
          <div className="auth-curtain-content">
            <AnimatePresence mode="wait">
              <motion.div
                key={isRegister ? "welcome" : "welcome-back"}
                initial={{ opacity: 0, y: 22 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                transition={{ duration: 0.4 }}
              >
                <span className="curtain-eyebrow">THE COZY STITCH</span>

                <h1>
                  {isRegister ? (
                    <>
                      Handmade,
                      <br />
                      from the heart.
                    </>
                  ) : (
                    <>
                      Welcome
                      <br />
                      Back!
                    </>
                  )}
                </h1>

                <p>
                  {isRegister
                    ? "Join our little world of thoughtful handmade creations, made with love and stitched with care."
                    : "We're delighted to have you with us again. Your little world of handmade happiness awaits."}
                </p>

                <span className="curtain-decoration">
                  ✦ &nbsp; STITCHED WITH LOVE &nbsp; ✦
                </span>
              </motion.div>
            </AnimatePresence>
          </div>
        </motion.aside>
      </div>
    </main>
  );
}

export default AuthLayout;
