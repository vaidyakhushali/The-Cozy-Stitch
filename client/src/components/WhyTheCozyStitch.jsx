
import { motion } from "framer-motion";
import {
  Heart,
  HandHeart,
  Gift,
  PackageCheck,
} from "lucide-react";

import "../styles/WhyTheCozyStitch.css";

const features = [
  {
    icon: HandHeart,
    number: "01",
    title: "Handmade With Love",
    description:
      "Every piece is carefully crocheted by hand, making each creation truly special.",
  },
  {
    icon: Heart,
    number: "02",
    title: "One Of A Kind",
    description:
      "Thoughtfully crafted details make every little stitch unique and full of character.",
  },
  {
    icon: Gift,
    number: "03",
    title: "Gifts With Meaning",
    description:
      "Turn everyday moments into beautiful memories with thoughtful handmade gifts.",
  },
  {
    icon: PackageCheck,
    number: "04",
    title: "Packed With Care",
    description:
      "Every order is carefully prepared and packed with love before reaching your doorstep.",
  },
];

function WhyTheCozyStitch() {
  return (
    <section className="why-TheCozyStitch">
      <motion.div
        className="why-heading"
        initial={{ opacity: 0, y: 30 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.8 }}
      >
        <span>✦ THE COZY STITCH PROMISE ✦</span>

        <h2>
          More than crochet.
          <br />
          <em>A little love in every stitch.</em>
        </h2>

        <p>
          Behind every handmade creation is a little patience,
          a lot of love, and countless thoughtful stitches.
        </p>
      </motion.div>

      <div className="why-features">
        {features.map((feature, index) => {
          const Icon = feature.icon;

          return (
            <motion.article
              className="why-feature"
              key={feature.number}
              initial={{ opacity: 0, y: 35 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{
                duration: 0.7,
                delay: index * 0.12,
              }}
              whileHover={{ y: -7 }}
            >
              <div className="why-feature-top">
                <span>{feature.number}</span>
                <motion.div
                  className="why-feature-icon"
                  whileHover={{
                    rotate: index % 2 === 0 ? -12 : 12,
                    scale: 1.12,
                    y: -2,
                  }}
                  transition={{ type: "spring", stiffness: 280, damping: 16 }}
                >
                  <Icon size={27} strokeWidth={1.2} />
                </motion.div>
              </div>

              <h3>{feature.title}</h3>
              <p>{feature.description}</p>
            </motion.article>
          );
        })}
      </div>
    </section>
  );
}

export default WhyTheCozyStitch;
