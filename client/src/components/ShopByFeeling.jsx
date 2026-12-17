
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";
import "../styles/ShopByFeeling.css";

const creations = [
    {
        id: 1,
        name: "Keychains",
        tagline: "LITTLE CHARMS, BIG PERSONALITY",
        description: "Tiny handmade companions to carry a little joy everywhere.",
        image: "/images/crochet-keychains.jpg",
        collection: "keychains",
        number: "01",
    },
    {
        id: 2,
        name: "Flowers",
        tagline: "BLOOMS THAT LAST FOREVER",
        description: "Beautiful crochet blooms, lovingly made to keep forever.",
        image: "/images/crochet-flowers.jpg",
        collection: "flowers",
        number: "02",
    },
    {
        id: 3,
        name: "Bags",
        tagline: "HANDMADE TO GO PLACES",
        description: "Unique crochet bags that bring a little charm to every outfit.",
        image: "/images/crochet-bags.jpg",
        collection: "bags",
        number: "03",
    },
    {
        id: 4,
        name: "Amigurumi",
        tagline: "A LITTLE FRIEND TO LOVE",
        description: "Adorable handmade characters stitched with love and care.",
        image: "/images/amigurumi.jpg",
        collection: "amigurumi",
        number: "04",
    },
];

function ShopByFeeling() {
    const [active, setActive] = useState(0);

    return (
        <section className="feeling-section">

            {/* SECTION HEADING */}
            <motion.div
                className="feeling-heading"
                initial={{ opacity: 0, y: 45 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.9 }}
            >
                <span className="feeling-eyebrow">
                    THE WORLD OF THE COZY STITCH
                </span>

                <h2>
                    Little things,
                    <br />
                    <em>made with love.</em>
                </h2>

                <p>
                    From tiny everyday charms to thoughtful handmade treasures. 
                    <br />
                    Find something that feels like you.
                </p>
            </motion.div>

            {/* CREATION PANELS */}
            <div className="feeling-panels">
                {creations.map((creation, index) => (
                    <motion.div
                        key={creation.id}
                        className={`feeling-panel ${
                            active === index ? "feeling-active" : ""
                        }`}
                        onMouseEnter={() => setActive(index)}
                        onFocus={() => setActive(index)}
                        onClick={() => setActive(index)}
                        animate={{
                            flex: active === index ? 2.2 : 1,
                        }}
                        transition={{
                            duration: 0.65,
                            ease: [0.22, 1, 0.36, 1],
                        }}
                    >
                        <motion.img
                            src={creation.image}
                            alt={`Handmade crochet ${creation.name}`}
                            loading="lazy"
                            decoding="async"
                            animate={{
                                scale: active === index ? 1.08 : 1,
                            }}
                            transition={{ duration: 1.2 }}
                        />

                        <div className="feeling-image-overlay" />

                        <div className="feeling-number">
                            {creation.number}
                        </div>

                        <div className="feeling-content">
                            <span className="feeling-tagline">
                                {creation.tagline}
                            </span>

                            <h3>{creation.name}</h3>

                            <AnimatePresence mode="wait">
                                {active === index && (
                                    <motion.div
                                        className="feeling-details"
                                        initial={{ opacity: 0, y: 20 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        exit={{ opacity: 0, y: 10 }}
                                        transition={{ duration: 0.4 }}
                                    >
                                        <p>{creation.description}</p>

                                        <Link
                                            to={`/shop?collection=${creation.collection}`}
                                            className="feeling-explore"
                                        >
                                            EXPLORE
                                            <ArrowUpRight size={17} />
                                        </Link>
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </div>
                    </motion.div>
                ))}
            </div>

            {/* PROGRESS */}
            <div className="feeling-progress">
                <span>0{active + 1}</span>

                <div className="feeling-progress-track">
                    <motion.div
                        className="feeling-progress-fill"
                        animate={{
                            width: `${((active + 1) / creations.length) * 100}%`,
                        }}
                        transition={{ duration: 0.5 }}
                    />
                </div>

                <span>04</span>
            </div>

        </section>
    );
}

export default ShopByFeeling;
