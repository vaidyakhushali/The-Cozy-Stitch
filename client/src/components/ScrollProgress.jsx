
import { useState } from "react";
import {
    motion,
    AnimatePresence,
    useMotionValueEvent,
    useReducedMotion,
    useScroll,
} from "framer-motion";
import { ArrowUp } from "lucide-react";
import "../styles/ScrollProgress.css";

function ScrollProgress() {
    const { scrollY, scrollYProgress } = useScroll();
    const prefersReducedMotion = useReducedMotion();
    const [showButton, setShowButton] = useState(() => window.scrollY > 300);

    useMotionValueEvent(scrollY, "change", (latest) => {
        const shouldShow = latest > 300;
        setShowButton((current) =>
            current === shouldShow ? current : shouldShow,
        );
    });

    const goToTop = () => {
        window.scrollTo({
            top: 0,
            behavior: prefersReducedMotion ? "instant" : "smooth",
        });
    };

    return (
        <>
            <div className="scroll-progress-track">
                <motion.div
                    className="scroll-progress-fill"
                    style={{
                        scaleX: scrollYProgress,
                        transformOrigin: "left",
                    }}
                />
            </div>

            <AnimatePresence>
                {showButton && (
                    <motion.button
                        className="scroll-top-button"
                        onClick={goToTop}
                        initial={{ opacity: 0, y: 20, scale: 0.8 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 20, scale: 0.8 }}
                        whileHover={{ y: -5, scale: 1.08 }}
                        whileTap={{ scale: 0.9 }}
                        aria-label="Go to top"
                        title="Back to top"
                    >
                        <ArrowUp size={21} strokeWidth={1.8} />
                    </motion.button>
                )}
            </AnimatePresence>
        </>
    );
}

export default ScrollProgress;
