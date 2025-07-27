export const API_BASE_URL =
  process.env.NODE_ENV === "production"
    ? "https://collab-backend-96f986fe4402.herokuapp.com"
    : "http://localhost:3000";

export const SOCKET_URL =
  process.env.NODE_ENV === "production"
    ? "https://collab-backend-96f986fe4402.herokuapp.com"
    : "http://localhost:3000";
