import { motion } from "framer-motion";
import "../styles/LoadingScreen.css";

function LoadingScreen() {
  return (
    <motion.div
      className="cozy-loader"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.35 }}
      role="status"
      aria-label="Loading The Cozy Stitch"
    >
      <div className="cozy-loader-content">
        <motion.div
          className="cozy-loader-icon"
          animate={{ rotate: 360 }}
          transition={{
            duration: 3,
            repeat: Infinity,
            ease: "linear",
          }}
        >
          <span>✿</span>
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          THE COZY STITCH
        </motion.h1>

        <p>Handmade with love, stitched with care.</p>

        <div className="cozy-loader-track">
          <motion.div
            className="cozy-loader-bar"
            animate={{ x: ["-100%", "100%"] }}
            transition={{
              duration: 1.4,
              repeat: Infinity,
              ease: "easeInOut",
            }}
          />
        </div>

        <motion.span
          className="cozy-loader-caption"
          animate={{ opacity: [0.45, 1, 0.45] }}
          transition={{ duration: 1.5, repeat: Infinity }}
        >
          A LITTLE MAGIC IS LOADING...
        </motion.span>
      </div>
    </motion.div>
  );
}

export default LoadingScreen;
