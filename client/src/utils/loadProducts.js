import { API_BASE_URL } from "../config/api";
import { normalizeProduct } from "./products";

export async function loadProducts(signal) {
  const response = await fetch(`${API_BASE_URL}/products`, { signal });

  if (!response.ok) {
    throw new Error("Unable to load products.");
  }

  const data = await response.json();
  const productList = Array.isArray(data)
    ? data
    : Array.isArray(data.products)
      ? data.products
      : [];

  return productList.map(normalizeProduct);
}
