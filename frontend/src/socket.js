import { io } from "socket.io-client";
import { API_BASE_URL } from "./config/api";

export const socket = io(API_BASE_URL, {
  withCredentials: true, // send HttpOnly cookie
  transports: ["websocket"],
});
