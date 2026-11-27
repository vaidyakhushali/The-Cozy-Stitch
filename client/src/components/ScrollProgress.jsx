
import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowUp } from "lucide-react";
import "../styles/ScrollProgress.css";

function ScrollProgress() {
    const [progress, setProgress] = useState(0);
    const [showButton, setShowButton] = useState(false);

    useEffect(() => {
        const updateScroll = () => {
            const scrollTop = window.scrollY;
            const scrollHeight =
                document.documentElement.scrollHeight -
                window.innerHeight;

            const percentage =
                scrollHeight > 0
                    ? (scrollTop / scrollHeight) * 100
                    : 0;

            setProgress(Math.min(100, Math.max(0, percentage)));
            setShowButton(scrollTop > 300);
        };

        updateScroll();

        window.addEventListener("scroll", updateScroll);
        window.addEventListener("resize", updateScroll);

        return () => {
            window.removeEventListener("scroll", updateScroll);
            window.removeEventListener("resize", updateScroll);
        };
    }, []);

    const goToTop = () => {
        window.scrollTo({
            top: 0,
            behavior: "smooth",
        });
    };

    return (
        <>
            <div className="scroll-progress-track">
                <motion.div
                    className="scroll-progress-fill"
                    style={{ width: `${progress}%` }}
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
