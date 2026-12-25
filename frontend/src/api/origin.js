// Use the same server for normal requests, refresh and Socket.IO.
const configured = import.meta.env.VITE_API_URL?.trim().replace(/\/+$/, "");
export const apiOrigin = configured || (import.meta.env.DEV ? "http://localhost:5000" : window.location.origin);
