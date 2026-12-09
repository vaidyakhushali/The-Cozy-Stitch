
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
  },
];

const smoothEase = [0.22, 1, 0.36, 1];

const introVariants = {
  hidden: { opacity: 0, y: 35 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.9,
      ease: smoothEase,
    },
  },
};

const cardVariants = {
  hidden: {
    opacity: 0,
    y: 65,
    scale: 0.96,
    filter: "blur(8px)",
  },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    filter: "blur(0px)",
    transition: {
      duration: 0.85,
      ease: smoothEase,
    },
  },
};

function Collections() {
  return (
    <main className="collections-page">

      {/* COLLECTION INTRO */}

      <section className="collections-intro">
        <motion.span
          variants={introVariants}
          initial="hidden"
          animate="visible"
          transition={{ delay: 0.2 }}
        >
          <Heart size={15} />
          A LITTLE WORLD OF HANDMADE HAPPINESS
        </motion.span>

        <motion.h1
          variants={introVariants}
          initial="hidden"
          animate="visible"
          transition={{ delay: 0.35 }}
        >
          Made by hand,
          <br />
          <em>loved forever.</em>
        </motion.h1>

        <motion.p
          variants={introVariants}
          initial="hidden"
          animate="visible"
          transition={{ delay: 0.5 }}
        >
          Every little creation has a story.
          Explore our world of handcrafted crochet pieces,
          made slowly, thoughtfully and with lots of love.
        </motion.p>
      </section>

      {/* COLLECTION CARDS */}

      <section className="collections-grid">
        {collections.map((collection, index) => {
          const Icon = collection.icon;

          return (
            <motion.article
              className="collection-card"
              key={collection.id}
              variants={cardVariants}
              initial="hidden"
              whileInView="visible"
              viewport={{
                once: true,
                amount: 0.2,
              }}
              transition={{
                delay: index * 0.12,
              }}
              whileHover={{
                y: -8,
                transition: {
                  duration: 0.35,
                  ease: smoothEase,
                },
              }}
            >
              <Link
                to={`/shop?collection=${collection.slug}`}
                className="collection-image-wrap"
              >
                <motion.img
                  src={collection.image}
                  alt={collection.name}
                  loading="lazy"
                  decoding="async"
                  whileHover={{ scale: 1.09 }}
                  transition={{
                    duration: 0.8,
                    ease: smoothEase,
                  }}
                />

                <span className="collection-number">
                  {collection.number}
                </span>

                <motion.span
                  className="collection-image-arrow"
                  whileHover={{
                    rotate: 45,
                    scale: 1.12,
                  }}
                  transition={{ duration: 0.3 }}
                >
                  <ArrowUpRight size={20} />
                </motion.span>

                <motion.span
                  className="collection-floating-icon"
                  whileHover={{
                    scale: 1.15,
                    rotate: -10,
                  }}
                  transition={{ duration: 0.3 }}
                >
                  <Icon size={19} />
                </motion.span>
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
      </section>

      {/* CLOSING MESSAGE */}

      <motion.section
        className="collections-closing"
        initial={{ opacity: 0, y: 45 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.25 }}
        transition={{
          duration: 0.9,
          ease: smoothEase,
        }}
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

      {/* FOOTER */}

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
