
import { motion } from "framer-motion";
import {
  ArrowUpRight,
  Heart,
  ShoppingBag,
  Sparkles,
  Gift,
} from "lucide-react";
import { Link } from "react-router-dom";
import "../styles/Collections.css";

const collections = [
  {
    id: 1,
    name: "The Little Charms Edit",
    slug: "keychains",
    subtitle: "LITTLE THINGS, BIG HAPPINESS",
    description:
      "Tiny handmade crochet companions that add a little charm to your everyday essentials.",
    image: "/images/keychain-collection.jpg",
    number: "01",
    icon: Heart,
    count: "01",
  },
  {
    id: 2,
    name: "The Bloom Edit",
    slug: "flowers",
    subtitle: "FLOWERS THAT LAST FOREVER",
    description:
      "Beautiful yarn blooms, thoughtfully crocheted to keep your favourite moments alive.",
    image: "/images/flower-collection.jpg",
    number: "02",
    icon: Sparkles,
    count: "02",
  },
  {
    id: 3,
    name: "The Everyday Edit",
    slug: "bags",
    subtitle: "CARRY A LITTLE HANDMADE LOVE",
    description:
      "One-of-a-kind crochet bags made to bring warmth, creativity and personality to your style.",
    image: "/images/bag-collection.jpg",
    number: "03",
    icon: ShoppingBag,
    count: "03",
  },
  {
    id: 4,
    name: "The Cuddle Edit",
    slug: "amigurumi",
    subtitle: "LITTLE FRIENDS, MADE WITH LOVE",
    description:
      "Adorable handmade plushies and soft companions, stitched with extra love.",
    image: "/images/amigurumi-collection.jpg",
    number: "04",
    icon: Gift,
    count: "04",
  },
];

const containerVariants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.12,
    },
  },
};

const cardVariants = {
  hidden: {
    opacity: 0,
    y: 45,
    clipPath: "inset(10% 0 0 0)",
  },
  visible: {
    opacity: 1,
    y: 0,
    clipPath: "inset(0% 0 0 0)",
    transition: {
      duration: 0.85,
      ease: [0.22, 1, 0.36, 1],
    },
  },
};

function Collections() {
  return (
    <main className="collections-page">
      {/* COLLECTION INTRO */}

      <section className="collections-intro">
        <motion.span
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
        >
          <Heart size={15} />
          A LITTLE WORLD OF HANDMADE HAPPINESS
        </motion.span>

        <motion.h1
          initial={{ opacity: 0, y: 35 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, delay: 0.2 }}
        >
          Made by hand,
          <br />
          <em>loved forever.</em>
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.5 }}
        >
          Every little creation has a story.
          Explore our world of handcrafted crochet pieces,
          made slowly, thoughtfully and with lots of love.
        </motion.p>
      </section>

      {/* COLLECTION CARDS */}

      <motion.section
        className="collections-grid"
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >
        {collections.map((collection) => {
          const Icon = collection.icon;

          return (
            <motion.article
              className="collection-card"
              key={collection.id}
              variants={cardVariants}
              whileHover={{ y: -7 }}
            >
              <Link
                to={`/shop?collection=${collection.slug}`}
                className="collection-image-wrap"
              >
                <motion.img
                  src={collection.image}
                  alt={collection.name}
                  whileHover={{ scale: 1.07 }}
                  transition={{ duration: 0.8 }}
                />

                <span className="collection-number">
                  {collection.number}
                </span>

                <span className="collection-image-arrow">
                  <ArrowUpRight size={20} />
                </span>

                <span className="collection-floating-icon">
                  <Icon size={19} />
                </span>
              </Link>

              <div className="collection-card-info">
                <span>{collection.subtitle}</span>

                <h2>{collection.name}</h2>

                <p>{collection.description}</p>

                <Link
                  to={`/shop?collection=${collection.slug}`}
                  className="collection-explore"
                >
                  EXPLORE COLLECTION
                  <ArrowUpRight size={16} />
                </Link>
              </div>
            </motion.article>
          );
        })}
      </motion.section>

      {/* CLOSING MESSAGE */}

      <motion.section
        className="collections-closing"
        initial={{ opacity: 0, y: 30 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.8 }}
      >
        <span>THE ART OF SLOW-MADE BEAUTY</span>

        <h2>
          Every stitch
          <br />
          <em>holds a little love.</em>
        </h2>

        <p>
          Not mass-produced. Not ordinary.
          Just thoughtful little creations, made one stitch at a time.
        </p>

        <Link to="/shop" className="collection-explore">
          DISCOVER ALL CREATIONS
          <ArrowUpRight size={16} />
        </Link>
      </motion.section>

      <footer className="collections-footer">
        <span>THE COZY STITCH © 2026</span>
        <span>HANDMADE WITH LOVE, STITCH BY STITCH</span>
        <Link to="/shop">
          SHOP ALL <ArrowUpRight size={15} />
        </Link>
      </footer>
    </main>
  );
}

export default Collections;
