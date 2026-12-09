
import {
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from "framer-motion";
import { ArrowRight, MoveDown } from "lucide-react";
import { Link } from "react-router-dom";
import { useRef } from "react";
import "../styles/Hero.css";

const smoothEase = [0.22, 1, 0.36, 1];

const reveal = {
  hidden: { opacity: 0, y: 55, filter: "blur(12px)" },
  visible: {
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
    transition: { duration: 1.1, ease: smoothEase },
  },
};

const yarnThreads = Array.from({ length: 6 }, (_, i) => ({
  id: i,
  left: `${(i * 37 + 8) % 100}%`,
  delay: (i % 6) * 1.1,
  duration: 9 + (i % 5) * 2,
  size: 8 + (i % 4) * 5,
}));

function Hero() {
  const heroRef = useRef(null);
  const prefersReducedMotion = useReducedMotion();

  const textReveal = prefersReducedMotion
    ? {
        hidden: { opacity: 0 },
        visible: { opacity: 1, transition: { duration: 0 } },
      }
    : reveal;

  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"],
  });

  const backgroundY = useTransform(
    scrollYProgress,
    [0, 1],
    prefersReducedMotion ? ["0%", "0%"] : ["0%", "22%"],
  );

  const contentY = useTransform(
    scrollYProgress,
    [0, 1],
    prefersReducedMotion ? ["0%", "0%"] : ["0%", "35%"],
  );

  const contentOpacity = useTransform(
    scrollYProgress,
    [0, 0.8],
    prefersReducedMotion ? [1, 1] : [1, 0],
  );

  return (
    <main className="hero-page hero-modern" id="home" ref={heroRef}>
      {/* BACKGROUND CURTAIN REVEAL */}

      <motion.div
        className="hero-background"
        initial={
          prefersReducedMotion
            ? false
            : { clipPath: "inset(0 0 100% 0)" }
        }
        animate={{ clipPath: "inset(0 0 0% 0)" }}
        transition={{
          duration: prefersReducedMotion ? 0 : 1.8,
          ease: smoothEase,
        }}
        style={{ y: backgroundY }}
      >
        {/* INDEPENDENT CINEMATIC BACKGROUND ZOOM */}

        <motion.div
          className="hero-background-image"
          animate={
            prefersReducedMotion
              ? { scale: 1 }
              : { scale: [1, 1.08] }
          }
          transition={{
            duration: prefersReducedMotion ? 0 : 24,
            repeat: prefersReducedMotion ? 0 : Infinity,
            repeatType: "reverse",
            ease: "easeInOut",
          }}
        />

        <motion.div
          className="hero-overlay"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{
            duration: prefersReducedMotion ? 0 : 2,
            delay: prefersReducedMotion ? 0 : 0.5,
          }}
        />

        <div className="hero-grain" />
      </motion.div>

      {/* FLOATING YARN DETAILS */}

      <div className="hero-petals">
        {!prefersReducedMotion &&
          yarnThreads.map((thread) => (
            <motion.span
              key={thread.id}
              className="hero-petal"
              style={{
                left: thread.left,
                width: thread.size,
                height: thread.size * 1.5,
              }}
              initial={{ y: "110vh", opacity: 0, rotate: 0 }}
              animate={{
                y: "-15vh",
                opacity: [0, 0.55, 0.4, 0],
                rotate: [0, 90, 180, 270],
                x: [0, 35, -25, 20],
              }}
              transition={{
                duration: thread.duration,
                delay: thread.delay,
                repeat: Infinity,
                ease: "linear",
              }}
            />
          ))}
      </div>

      {/* MAIN CONTENT */}

      <motion.section
        className="hero-content"
        style={{ y: contentY, opacity: contentOpacity }}
      >
        <motion.div
          className="hero-copy"
          initial={prefersReducedMotion ? false : "hidden"}
          animate="visible"
          transition={{
            staggerChildren: prefersReducedMotion ? 0 : 0.18,
            delayChildren: prefersReducedMotion ? 0 : 0.9,
          }}
        >
          <motion.span className="hero-eyebrow" variants={textReveal}>
            <span className="eyebrow-line" />
            LITTLE THINGS, MADE WITH LOVE
            <span className="eyebrow-line" />
          </motion.span>

          <motion.h1 variants={textReveal}>
            A little more
            <br />
            <motion.em
              initial={
                prefersReducedMotion
                  ? false
                  : { opacity: 0, clipPath: "inset(0 100% 0 0)" }
              }
              animate={{ opacity: 1, clipPath: "inset(0 0% 0 0)" }}
              transition={{
                duration: prefersReducedMotion ? 0 : 1.3,
                delay: prefersReducedMotion ? 0 : 1.4,
                ease: smoothEase,
              }}
            >
              handmade, more love.
            </motion.em>
          </motion.h1>

          <motion.p className="hero-caption" variants={textReveal}>
            Thoughtfully handcrafted crochet pieces, made to bring
            <br />
            warmth, charm and a little joy into everyday moments.
          </motion.p>

          <motion.div
            variants={textReveal}
            whileHover={{ y: -5 }}
            whileTap={{ scale: 0.96 }}
          >
            <Link to="/shop" className="hero-explore">
              <span>EXPLORE OUR CREATIONS</span>

              <motion.span
                className="hero-arrow"
                whileHover={{ rotate: -45, scale: 1.15 }}
                transition={{ type: "spring", stiffness: 250 }}
              >
                <ArrowRight size={19} />
              </motion.span>
            </Link>
          </motion.div>
        </motion.div>

        {/* VERTICAL SIDE REVEAL */}

        <motion.div
          className="hero-side-note"
          initial={
            prefersReducedMotion
              ? false
              : { clipPath: "inset(100% 0 0 0)", opacity: 0 }
          }
          animate={{ clipPath: "inset(0% 0 0 0)", opacity: 1 }}
          transition={{
            duration: prefersReducedMotion ? 0 : 1.2,
            delay: prefersReducedMotion ? 0 : 1.8,
            ease: smoothEase,
          }}
        >
        </motion.div>
      </motion.section>

      {/* BOTTOM DETAILS */}

      <motion.footer
        className="hero-bottom"
        initial={prefersReducedMotion ? false : { opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{
          duration: prefersReducedMotion ? 0 : 1,
          delay: prefersReducedMotion ? 0 : 2,
        }}
      >
        <div className="hero-bottom-left">
          <span>AHMEDABAD · INDIA</span>
          <span className="hero-bottom-divider" />
          <span>STITCHED WITH LOVE</span>
        </div>

        <Link to="/collections" className="hero-scroll">
          DISCOVER THE COLLECTION
          <motion.span
            animate={{ x: [0, 7, 0] }}
            transition={{
              duration: 1.5,
              repeat: Infinity,
              ease: "easeInOut",
            }}
          >
            <ArrowRight size={15} />
          </motion.span>
        </Link>
      </motion.footer>

      {/* SCROLL INDICATOR */}

      <motion.div
        className="hero-scroll-indicator"
        initial={prefersReducedMotion ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: prefersReducedMotion ? 0 : 2.3 }}
      >
        <span>SCROLL TO EXPLORE</span>

        <motion.div
          animate={{ y: [0, 9, 0] }}
          transition={{
            duration: 1.5,
            repeat: Infinity,
            ease: "easeInOut",
          }}
        >
          <MoveDown size={15} />
        </motion.div>
      </motion.div>
    </main>
  );
}

export default Hero;
