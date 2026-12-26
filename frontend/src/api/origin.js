// Keep refresh cookies first-party on the hosted site. Socket.IO needs a direct
// WebSocket connection because the HTTP rewrite only covers /api.
const hosted = window.location.hostname === "chat91169.vercel.app";
const configured = import.meta.env.VITE_API_URL?.trim().replace(/\/+$/, "");
const fallback = import.meta.env.DEV ? "http://localhost:5000" : window.location.origin;
export const apiOrigin = hosted ? window.location.origin : configured || fallback;
export const socketOrigin = hosted ? "https://silence91169-chat-api.onrender.com" : apiOrigin;
