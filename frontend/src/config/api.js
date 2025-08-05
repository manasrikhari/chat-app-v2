export const API_BASE_URL =
  process.env.NODE_ENV === "production"
    ? import.meta.env.VITE_API_BASE_URL // ✅ Local backend
    : "http://localhost:3000"; // ✅ Fixed: Added VITE_ prefix

export const SOCKET_URL =
  process.env.NODE_ENV === "production"
    ? import.meta.env.VITE_SOCKET_URL // ✅ Local backend
    : "http://localhost:3000"; // ✅ This was already correct
