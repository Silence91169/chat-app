import { apiOrigin } from "../api/origin.js";
import { io } from "socket.io-client";

const socket = io(apiOrigin, {
  autoConnect: false,
  transports: ["websocket"],
  withCredentials: true,
});

export default socket;
