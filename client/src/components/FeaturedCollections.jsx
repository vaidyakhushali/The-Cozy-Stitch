
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";
import "../styles/FeaturedCollections.css";

const collections = [
    {
        id: 1,
        name: "The Little Charms Edit",
        subtitle: "TINY TREASURES, ENDLESS JOY",
        description:
            "Adorable handmade keychains, tiny characters and little keepsakes to make every day special.",
        image: "/images/keychain-collection.jpg",
        detailImage: "/images/keychain-detail.jpg",
        slug: "keychains",
        number: "01",
    },
    {
        id: 2,
        name: "The Bloom Edit",
        subtitle: "FLOWERS THAT LAST FOREVER",
        description:
            "Beautiful crochet roses, tulips and timeless bouquets, carefully stitched to last.",
        image: "/images/flower-collection.jpg",
        detailImage: "/images/flower-detail.jpg",
        slug: "flowers",
        number: "02",
    },
    {
        id: 3,
        name: "The Everyday Edit",
        subtitle: "CARRY A LITTLE CREATIVITY",
        description:
            "Unique crochet bags and everyday accessories that bring handmade charm to your style.",
        image: "/images/bag-collection.jpg",
        detailImage: "/images/bag-detail.jpg",
        slug: "bags",
        number: "03",
    },
    {
        id: 4,
        name: "The Cuddle Edit",
        subtitle: "MADE TO BE LOVED",
        description:
            "Soft and adorable crochet companions, made stitch by stitch with extra love.",
        image: "/images/amigurumi-collection.jpg",
        detailImage: "/images/amigurumi-detail.jpg",
        slug: "amigurumi",
        number: "04",
    },
];

function FeaturedCollections() {
    const [active, setActive] = useState(0);
    const current = collections[active];

    const next = () => {
        setActive((previous) => (previous + 1) % collections.length);
    };

    const previous = () => {
        setActive(
            (previous) =>
                (previous - 1 + collections.length) % collections.length
        );
    };

    return (
        <section className="fleur-edit">

            {/* SECTION HEADING */}
            <motion.div
                className="fleur-edit-heading"
                initial={{ opacity: 0, y: 35 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.9 }}
            >
                <span>THE WORLD OF THE COZY STITCH</span>

                <h2>
                    The Handmade
                    <br />
                    <em>edit.</em>
                </h2>

                <p>
                    Thoughtfully handcrafted collections, made for the little
                    things that make life beautiful.
                </p>
            </motion.div>

            <div className="fleur-edit-showcase">

                {/* MAIN IMAGE */}
                <div className="fleur-edit-image">
                    <AnimatePresence mode="wait">
                        <motion.img
                            key={current.id}
                            src={current.image}
                            alt={current.name}
                            initial={{ opacity: 0, scale: 1.12 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 1.04 }}
                            transition={{ duration: 0.9 }}
                        />
                    </AnimatePresence>

                    <div className="fleur-edit-image-overlay" />

                    <span className="fleur-edit-image-label">
                        THE COZY STITCH · {current.number}
                    </span>
                </div>

                {/* DETAIL IMAGE */}
                <motion.div
                    className="fleur-edit-detail-image"
                    key={`detail-${current.id}`}
                    initial={{ opacity: 0, x: 35, rotate: 5 }}
                    animate={{ opacity: 1, x: 0, rotate: 3 }}
                    transition={{ duration: 0.8 }}
                >
                    <img
                        src={current.detailImage}
                        alt={`${current.name} handmade crochet detail`}
                    />
                </motion.div>

                {/* TEXT */}
                <div className="fleur-edit-copy">
                    <AnimatePresence mode="wait">
                        <motion.div
                            key={current.id}
                            initial={{ opacity: 0, y: 30 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -20 }}
                            transition={{ duration: 0.55 }}
                        >
                            <span className="fleur-edit-subtitle">
                                {current.subtitle}
                            </span>

                            <h3>{current.name}</h3>

                            <p>{current.description}</p>

                            <Link
                                to={`/shop?collection=${current.slug}`}
                                className="fleur-edit-link"
                            >
                                EXPLORE COLLECTION
                                <ArrowUpRight size={18} />
                            </Link>
                        </motion.div>
                    </AnimatePresence>
                </div>

                {/* CONTROLS */}
                <div className="fleur-edit-controls">
                    <div className="fleur-edit-count">
                        <span>0{active + 1}</span>
                        <span className="fleur-edit-line" />
                        <span>04</span>
                    </div>

                    <div className="fleur-edit-navigation">
                        <button
                            onClick={previous}
                            aria-label="Previous collection"
                        >
                            <ArrowLeft size={18} />
                        </button>

                        <button
                            onClick={next}
                            aria-label="Next collection"
                        >
                            <ArrowRight size={18} />
                        </button>
                    </div>
                </div>
            </div>

            {/* COLLECTION TABS */}
            <div className="fleur-edit-bottom">
                {collections.map((item, index) => (
                    <button
                        key={item.id}
                        className={
                            active === index
                                ? "edit-tab active"
                                : "edit-tab"
                        }
                        onClick={() => setActive(index)}
                    >
                        <span>{item.number}</span>
                        {item.name}
                    </button>
                ))}

                <Link to="/collections" className="fleur-edit-all">
                    ALL COLLECTIONS
                    <ArrowUpRight size={16} />
                </Link>
            </div>

        </section>
    );
}

export default FeaturedCollections;
