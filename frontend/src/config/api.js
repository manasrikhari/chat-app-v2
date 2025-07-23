export const API_BASE_URL =
  process.env.NODE_ENV === "production"
    ? "https://chat-app-production-f384.up.railway.app" 
    : "http://localhost:3000";

export const SOCKET_URL =
  process.env.NODE_ENV === "production"
    ? "https://chat-app-production-f384.up.railway.app" 
    : "http://localhost:3000";
