const configuredApiUrl = import.meta.env.VITE_API_URL?.trim();
const defaultApiUrl = import.meta.env.DEV
  ? "http://localhost:5000/api"
  : "/api";

export const API_BASE_URL = (configuredApiUrl || defaultApiUrl).replace(
  /\/+$/,
  "",
);
