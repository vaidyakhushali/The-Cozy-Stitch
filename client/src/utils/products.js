
import { API_BASE_URL } from "../config/api";

const API_ORIGIN = new URL(API_BASE_URL).origin;

export const normalizeCategory = (category = "") => {
  const value = String(category).toUpperCase().trim();

  if (value.includes("FLOWER") || value.includes("BOUQUET")) {
    return "FLOWERS";
  }

  if (value.includes("BAG")) return "BAGS";

  if (value.includes("PLUSH") || value.includes("AMIGURUMI")) {
    return "PLUSHIES";
  }

  if (value.includes("KEYCHAIN")) return "KEYCHAINS";

  if (value.includes("HOME DECOR") || value.includes("HOME DÉCOR")) {
    return "HOME DECOR";
  }
 
  if (value.includes("ACCESSOR")) return "ACCESSORIES";

  return value;
};

export const getCollection = (category) => {
  const collectionMap = {
    FLOWERS: "bouquets",
    BAGS: "bags",
    PLUSHIES: "plushies",
    KEYCHAINS: "keychains",
    "HOME DECOR": "home-decor",
    ACCESSORIES: "accessories",
  };

  return collectionMap[normalizeCategory(category)] || "other";
};

const normalizeImageUrl = (image) => {
  if (!image) return "";

  const imageValue = String(image).trim();

  try {
    const imageUrl = new URL(imageValue, API_ORIGIN);

    if (imageUrl.pathname.startsWith("/uploads/")) {
      return `${API_ORIGIN}${imageUrl.pathname}${imageUrl.search}${imageUrl.hash}`;
    }

    return imageUrl.href;
  } catch {
    return imageValue;
  }
};

export const normalizeProduct = (product) => {
  const category = normalizeCategory(product.category);

  return {
    ...product,
    id: Number(product.id),
    name: product.name || "Handmade Creation",
    category,
    collection: getCollection(category),
    price: Number(product.price || 0),
    oldPrice: Number(
      product.old_price ?? product.oldPrice ?? product.price ?? 0,
    ),
    image: normalizeImageUrl(
      product.image || product.image_url || product.product_image || "",
    ),
    tag: product.tag || "HANDMADE",
    description: product.description || "",
    stock: Number(product.stock || 0),
  };
};
