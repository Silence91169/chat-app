import { socketOrigin } from "../api/origin.js";
import { io } from "socket.io-client";

const socket = io(socketOrigin, {
  autoConnect: false,
  transports: ["websocket"],
  withCredentials: true,
});

export default socket;
