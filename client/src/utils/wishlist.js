import { API_BASE_URL } from "../config/api";

const getToken = () => localStorage.getItem("token");

const wishlistRequest = async (endpoint, options = {}) => {
  const token = getToken();

  if (!token) {
    throw new Error("Please login to manage your wishlist.");
  }

  const response = await fetch(`${API_BASE_URL}/wishlist${endpoint}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      ...options.headers,
    },
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Wishlist request failed.");
  }

  return data;
};

export const fetchWishlist = () => wishlistRequest("");

export const addWishlistItem = (productId) =>
  wishlistRequest("", {
    method: "POST",
    body: JSON.stringify({ productId }),
  });

export const removeWishlistItem = (productId) =>
  wishlistRequest(`/${productId}`, {
    method: "DELETE",
  });
